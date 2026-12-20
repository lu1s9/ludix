// Checks the database and storage access rules against a running Supabase:
// who can read and write what. Run it against the local stack:
//
//   pnpm dlx supabase start
//   eval "$(pnpm dlx supabase status -o env)" && node scripts/check-access.mjs
//
// It needs the service key to create and delete two throwaway accounts, so
// never point it at production.
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const { API_URL, ANON_KEY, SERVICE_ROLE_KEY } = process.env
if (!API_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  console.error('Missing API_URL, ANON_KEY or SERVICE_ROLE_KEY in the environment.')
  process.exit(2)
}
if (!/127\.0\.0\.1|localhost/.test(API_URL)) {
  console.error('Refusing to run against a non-local Supabase.')
  process.exit(2)
}

const options = { auth: { persistSession: false, autoRefreshToken: false } }
const admin = createClient(API_URL, SERVICE_ROLE_KEY, options)
const anon = createClient(API_URL, ANON_KEY, options)

let failures = 0
function check(name, passed, detail = '') {
  if (!passed) failures++
  console.log(`${passed ? 'ok  ' : 'FAIL'} ${name}${passed || !detail ? '' : ` — ${detail}`}`)
}

async function account(label) {
  const email = `${label}-${randomUUID()}@example.test`
  const password = randomUUID()
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })
  if (error) throw error
  const client = createClient(API_URL, ANON_KEY, options)
  const signIn = await client.auth.signInWithPassword({ email, password })
  if (signIn.error) throw signIn.error
  return { id: data.user.id, client }
}

const activity = (id = randomUUID()) => ({
  id,
  schemaVersion: 2,
  type: 'true-false',
  title: { en: 'Access check' },
  locales: ['en'],
  theme: 'default',
  content: { statements: [], shuffle: false },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
})
const row = (ownerId, data = activity()) => ({ id: data.id, owner_id: ownerId, data })
const jpeg = (bytes = 64) => {
  const buf = new Uint8Array(Math.max(bytes, 4))
  buf[0] = 0xff
  buf[1] = 0xd8
  buf[2] = 0xff
  buf[3] = 0xe0
  return new Blob([buf], { type: 'image/jpeg' })
}

const alice = await account('alice')
const bob = await account('bob')
const carol = await account('carol')
const dave = await account('dave')

try {
  // --- activities: owners
  const mine = row(alice.id)
  const created = await alice.client.from('activities').insert(mine)
  check('owner can create an activity', !created.error, created.error?.message)

  const own = await alice.client.from('activities').select('id').eq('id', mine.id)
  check('owner can read their activity', own.data?.length === 1)

  const forged = await alice.client.from('activities').insert(row(bob.id))
  check('cannot create an activity for someone else', Boolean(forged.error))

  const mismatched = await alice.client
    .from('activities')
    .insert({ ...row(alice.id), id: randomUUID() })
  check('rejects a row whose id differs from the activity id', Boolean(mismatched.error))

  const huge = activity()
  huge.title = { en: 'x'.repeat(400_000) }
  const oversized = await alice.client.from('activities').insert(row(alice.id, huge))
  check('rejects an oversized activity', Boolean(oversized.error))

  // --- activities: other accounts
  const peek = await bob.client.from('activities').select('id').eq('id', mine.id)
  check("another account cannot read someone's activity", peek.data?.length === 0)

  const all = await bob.client.from('activities').select('id')
  check('another account lists only its own activities', all.data?.length === 0)

  const tamper = await bob.client
    .from('activities')
    .update({ is_public: true, data: { ...mine.data, title: { en: 'Hacked' } } })
    .eq('id', mine.id)
    .select('id')
  check("another account cannot update someone's activity", (tamper.data?.length ?? 0) === 0)

  const wipe = await bob.client.from('activities').delete().eq('id', mine.id).select('id')
  check("another account cannot delete someone's activity", (wipe.data?.length ?? 0) === 0)

  const steal = await bob.client.from('activities').upsert(row(bob.id, mine.data))
  check('another account cannot take over an activity id', Boolean(steal.error))

  const intact = await admin
    .from('activities')
    .select('owner_id,is_public,data')
    .eq('id', mine.id)
    .single()
  check(
    'the activity is unchanged after those attempts',
    intact.data?.owner_id === alice.id &&
      intact.data.is_public === false &&
      intact.data.data.title.en === 'Access check',
  )

  const giveAway = await alice.client
    .from('activities')
    .update({ owner_id: bob.id })
    .eq('id', mine.id)
  const stillMine = await admin.from('activities').select('owner_id').eq('id', mine.id).single()
  check(
    'an owner cannot hand a row to another account',
    Boolean(giveAway.error) || stillMine.data?.owner_id === alice.id,
  )

  // --- activities: visitors without an account
  const anonList = await anon.from('activities').select('id')
  check('a visitor cannot read the table', Boolean(anonList.error) || anonList.data?.length === 0)

  const anonInsert = await anon.from('activities').insert(row(alice.id))
  check('a visitor cannot create activities', Boolean(anonInsert.error))

  const hidden = await anon.rpc('get_public_activity', { activity_id: mine.id })
  check('a private activity is not reachable by id', !hidden.error && hidden.data === null)

  const share = await alice.client.from('activities').update({ is_public: true }).eq('id', mine.id)
  check('owner can share an activity', !share.error, share.error?.message)

  const visible = await anon.rpc('get_public_activity', { activity_id: mine.id })
  check('a shared activity is reachable by id', visible.data?.id === mine.id)

  const asBob = await bob.client.rpc('get_public_activity', { activity_id: mine.id })
  check('a shared activity is reachable by another account', asBob.data?.id === mine.id)

  const stillNoList = await anon.from('activities').select('id')
  check(
    'shared activities still cannot be listed',
    Boolean(stillNoList.error) || stillNoList.data?.length === 0,
  )
  const bobList = await bob.client.from('activities').select('id')
  check('nor by another account', bobList.data?.length === 0)

  const unshare = await alice.client
    .from('activities')
    .update({ is_public: false })
    .eq('id', mine.id)
  const goneAgain = await anon.rpc('get_public_activity', { activity_id: mine.id })
  check('unsharing hides it again', !unshare.error && goneAgain.data === null)

  // Saving again must not change whether it is shared.
  await alice.client.from('activities').update({ is_public: true }).eq('id', mine.id)
  await alice.client.from('activities').upsert({ id: mine.id, owner_id: alice.id, data: mine.data })
  const kept = await admin.from('activities').select('is_public').eq('id', mine.id).single()
  check('saving an activity keeps its sharing setting', kept.data?.is_public === true)

  // --- account limit
  const many = Array.from({ length: 499 }, () => row(alice.id))
  const fill = await alice.client.from('activities').insert(many)
  const overflow = await alice.client.from('activities').insert(row(alice.id))
  check('an account can hold 500 activities', !fill.error, fill.error?.message)
  check('and no more than that', Boolean(overflow.error))
  const bobCreates = await bob.client.from('activities').insert(row(bob.id))
  check("one account's limit does not affect another", !bobCreates.error, bobCreates.error?.message)

  const resave = await alice.client.from('activities').upsert({
    id: mine.id,
    owner_id: alice.id,
    data: { ...mine.data, title: { en: 'Edited at the limit' } },
  })
  check(
    'an account at the limit can still save its activities',
    !resave.error,
    resave.error?.message,
  )

  // Simultaneous inserts must not slip past the limit.
  await Promise.all(
    Array.from({ length: 8 }, () =>
      carol.client.from('activities').insert(Array.from({ length: 300 }, () => row(carol.id))),
    ),
  )
  const carolRows = await admin
    .from('activities')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', carol.id)
  check(
    'simultaneous inserts cannot exceed the limit',
    carolRows.count !== null && carolRows.count <= 500,
    `${carolRows.count} rows`,
  )

  // --- images
  const images = (client) => client.storage.from('activity-images')
  const path = `${alice.id}/${randomUUID()}.jpg`

  const upload = await images(alice.client).upload(path, jpeg(), { contentType: 'image/jpeg' })
  check('owner can upload an image to their folder', !upload.error, upload.error?.message)

  const elsewhere = await images(alice.client).upload(`${bob.id}/${randomUUID()}.jpg`, jpeg(), {
    contentType: 'image/jpeg',
  })
  check("cannot upload into someone else's folder", Boolean(elsewhere.error))

  const loose = await images(alice.client).upload(`${randomUUID()}.jpg`, jpeg(), {
    contentType: 'image/jpeg',
  })
  check('cannot upload outside a folder', Boolean(loose.error))

  const anonUpload = await images(anon).upload(`${alice.id}/${randomUUID()}.jpg`, jpeg(), {
    contentType: 'image/jpeg',
  })
  check('a visitor cannot upload images', Boolean(anonUpload.error))

  const notImage = await images(alice.client).upload(
    `${alice.id}/${randomUUID()}.html`,
    new Blob(['<script>alert(1)</script>'], { type: 'text/html' }),
    { contentType: 'text/html' },
  )
  check('rejects files that are not JPEG images', Boolean(notImage.error))

  const tooBig = await images(alice.client).upload(
    `${alice.id}/${randomUUID()}.jpg`,
    jpeg(1_200_000),
    {
      contentType: 'image/jpeg',
    },
  )
  check('rejects images over 1 MB', Boolean(tooBig.error))

  const badExt = await images(alice.client).upload(`${alice.id}/${randomUUID()}.txt`, jpeg(), {
    contentType: 'image/jpeg',
  })
  check('rejects non-.jpg filenames even with image/jpeg MIME', Boolean(badExt.error))

  const nested = await images(alice.client).upload(
    `${alice.id}/nested/${randomUUID()}.jpg`,
    jpeg(),
    {
      contentType: 'image/jpeg',
    },
  )
  check('rejects nested subdirectories inside a user folder', Boolean(nested.error))

  const canUploadAnon = await anon.rpc('can_upload_image')
  check('a visitor cannot call can_upload_image()', Boolean(canUploadAnon.error))

  const publicUrl = images(anon).getPublicUrl(path).data.publicUrl
  const fetched = await fetch(publicUrl)
  check(
    'an uploaded image is readable by its URL',
    fetched.ok && fetched.headers.get('content-type') === 'image/jpeg',
  )

  const overwrite = await images(bob.client).upload(path, jpeg(8), {
    contentType: 'image/jpeg',
    upsert: true,
  })
  check("another account cannot overwrite someone's image", Boolean(overwrite.error))

  await images(bob.client).remove([path])
  await images(anon).remove([path])
  const survives = await fetch(`${publicUrl}?v=${randomUUID()}`)
  check("others cannot delete someone's image", survives.ok)

  const bobSees = await images(bob.client).list(alice.id)
  check("another account cannot list someone's folder", (bobSees.data?.length ?? 0) === 0)

  // --- orphan image detection
  const unrefAnon = await anon.rpc('unreferenced_image_paths', { candidate_paths: [path] })
  check('a visitor cannot call unreferenced_image_paths()', Boolean(unrefAnon.error))

  const bobFakePath = `${bob.id}/${randomUUID()}.jpg`
  const unrefBefore = await alice.client.rpc('unreferenced_image_paths', {
    candidate_paths: [path, bobFakePath],
  })
  check(
    'unreferenced_image_paths returns only the caller’s unused paths',
    !unrefBefore.error &&
      Array.isArray(unrefBefore.data) &&
      unrefBefore.data.length === 1 &&
      unrefBefore.data[0] === path,
    JSON.stringify(unrefBefore.data),
  )

  await alice.client
    .from('activities')
    .update({
      data: {
        ...mine.data,
        content: {
          statements: [{ id: 's1', text: { en: 'Img' }, image: publicUrl, correct: true }],
          shuffle: false,
        },
      },
    })
    .eq('id', mine.id)
  const unrefWhileUsed = await alice.client.rpc('unreferenced_image_paths', {
    candidate_paths: [path],
  })
  check(
    'unreferenced_image_paths keeps paths still referenced by an activity',
    !unrefWhileUsed.error && Array.isArray(unrefWhileUsed.data) && unrefWhileUsed.data.length === 0,
    JSON.stringify(unrefWhileUsed.data),
  )

  const removed = await images(alice.client).remove([path])
  check('owner can delete their image', !removed.error && removed.data?.length === 1)

  // --- keep-alive
  const keepAliveAnonRead = await anon.from('keep_alive').select('id')
  check('a visitor cannot read keep_alive directly', Boolean(keepAliveAnonRead.error))

  const keepAliveAuthRead = await alice.client.from('keep_alive').select('id')
  check('an account cannot read keep_alive directly', Boolean(keepAliveAuthRead.error))

  const keepAliveAnonWrite = await anon
    .from('keep_alive')
    .update({ touched_at: new Date().toISOString() })
    .eq('id', 1)
  check('a visitor cannot write keep_alive directly', Boolean(keepAliveAnonWrite.error))

  const beat = await anon.rpc('heartbeat')
  check('a visitor can invoke heartbeat()', !beat.error, beat.error?.message)

  // --- self-service account deletion (ARCO / GDPR / Google Play)
  const anonDeleteAccount = await anon.rpc('delete_my_account')
  check('a visitor cannot call delete_my_account()', Boolean(anonDeleteAccount.error))

  const daveActivity = row(dave.id)
  await dave.client.from('activities').insert(daveActivity)
  const daveImg = `${dave.id}/${randomUUID()}.jpg`
  await images(dave.client).upload(daveImg, jpeg(), { contentType: 'image/jpeg' })
  await images(dave.client).remove([daveImg])

  const selfDeleted = await dave.client.rpc('delete_my_account')
  check(
    'an authenticated user can delete their own account',
    !selfDeleted.error,
    selfDeleted.error?.message,
  )

  const daveRowsAfter = await admin
    .from('activities')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', dave.id)
  check('deleting an account removes all of its activities', daveRowsAfter.count === 0)

  const daveUserAfter = await admin.auth.admin.getUserById(dave.id)
  check('deleting an account removes the auth user record', Boolean(daveUserAfter.error))

  const aliceStillExists = await admin
    .from('activities')
    .select('id')
    .eq('id', mine.id)
    .maybeSingle()
  check(
    'deleting one account does not affect other accounts',
    aliceStillExists.data?.id === mine.id,
  )
} finally {
  // Deleting the accounts removes their activities too.
  for (const { id } of [alice, bob, carol, dave]) {
    const { data } = await admin.storage.from('activity-images').list(id)
    if (data?.length)
      await admin.storage.from('activity-images').remove(data.map((file) => `${id}/${file.name}`))
    await admin.auth.admin.deleteUser(id).catch(() => undefined)
  }
}

console.log(failures ? `\n${failures} check(s) failed.` : '\nAll access checks passed.')
process.exit(failures ? 1 : 0)
