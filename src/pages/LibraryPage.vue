<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import { activityCatalog } from '@/activities/catalog'
import { useCreateActivity } from '@/activities/createActivity'
import { registry } from '@/activities/registry'
import { cloudEnabled } from '@/cloud/client'
import ActionMenu, { type ActionMenuItem } from '@/components/ActionMenu.vue'
import AppLogo from '@/components/AppLogo.vue'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import LoadError from '@/components/LoadError.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import TypeIcon from '@/components/TypeIcon.vue'
import { useRequest } from '@/composables/useRequest'
import { toasts } from '@/composables/useToasts'
import { resolveText } from '@/core/activity'
import { importActivityJson } from '@/core/importJson'
import { saveUnlessOlder, uploadAllPending } from '@/core/pendingSync'
import type { Activity, Locale } from '@/core/types'
import {
  activeStorage,
  cloudStorage,
  deleteAccount,
  deviceStorage,
  pendingStorage,
  user,
} from '@/session'

const { t, locale } = useI18n()
const router = useRouter()
const create = useCreateActivity()

const activities = ref<Activity[]>()
/** Activities still on this device while signed in to an account. */
const onDevice = ref<Activity[]>([])
const moveState = ref<'idle' | 'working'>('idle')
/** How the last "move to my account" ended, when not everything was moved. */
const moveResult = ref<{ moved: number; total: number }>()

/** The title in the app's language, or in whichever language it was written. */
function titleOf(activity: Activity): string {
  return resolveText(activity.title, locale.value as Locale) || t('common.untitled')
}

const loader = useRequest(async () => {
  const storage = await activeStorage()
  const cloud = cloudStorage.value
  // The device's own are read first: they stay visible if the account cannot be reached.
  onDevice.value = cloud ? await deviceStorage.list().catch(() => []) : []
  // Changes a closed tab could not upload go up before the list is read.
  if (cloud && pendingStorage.value) await uploadAllPending(pendingStorage.value, cloud)
  return storage.list()
})

async function applyLoad(start: () => Promise<boolean>) {
  const afterError = loader.state.value === 'error'
  if (!(await start()) || !loader.data.value) return
  activities.value = loader.data.value
  // A normal load says nothing (the list is enough); one that worked after failing does.
  if (afterError) toasts.success(t('library.loadedAfterError', activities.value.length))
}

const load = () => applyLoad(loader.run)
const retryLoad = () => applyLoad(loader.retry)

const heading = ref<HTMLElement>()
/** The activity whose deletion is being confirmed. */
const deleting = ref<Activity>()
const deleteState = ref<'idle' | 'working' | 'error'>('idle')

function askDelete(activity: Activity) {
  deleteState.value = 'idle'
  deleting.value = activity
}

async function confirmDelete() {
  const activity = deleting.value
  if (!activity) return
  deleteState.value = 'working'
  try {
    await (await activeStorage()).remove(activity.id)
    // Its changes not uploaded yet go with it, or they would bring it back.
    await pendingStorage.value?.remove(activity.id).catch(() => undefined)
  } catch {
    deleteState.value = 'error'
    return
  }
  deleteState.value = 'idle'
  deleting.value = undefined
  await load()
  // The row and its menu are gone: focus goes to the top of the list.
  await nextTick()
  heading.value?.focus()
}

function menuItems(activity: Activity): ActionMenuItem[] {
  return [
    {
      key: 'edit',
      label: t('common.edit'),
      icon: 'M4 20h4L19 9l-4-4L4 16z',
      to: { name: 'edit', params: { id: activity.id } },
    },
    {
      key: 'print',
      label: t('print.print'),
      icon: 'M7 9V3h10v6M7 18H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M7 14h10v7H7z',
      to: { name: 'print', params: { id: activity.id } },
    },
    {
      key: 'delete',
      label: t('common.delete'),
      icon: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
      danger: true,
      separated: true,
    },
  ]
}

/**
 * Copies the device's activities to the account, removing each once it is
 * safely there. One that fails stays on the device and does not stop the
 * rest, so trying again only has the missing ones left to move.
 */
async function moveToAccount() {
  const cloud = cloudStorage.value
  if (!cloud || moveState.value === 'working') return
  moveState.value = 'working'
  moveResult.value = undefined
  const total = onDevice.value.length
  let moved = 0
  for (const activity of onDevice.value) {
    try {
      // Same activity already in the account and at least as recent: keep that one.
      await saveUnlessOlder(cloud, activity)
      await deviceStorage.remove(activity.id)
      moved++
    } catch {
      // Stays on the device.
    }
  }
  moveState.value = 'idle'
  if (moved < total) moveResult.value = { moved, total }
  else toasts.success(t('library.moved', moved))
  await load()
}

const fileInput = ref<HTMLInputElement>()
/** Why the last file was not opened: not a Ludix copy, or a copy that could not be saved. */
const importState = ref<'idle' | 'saving' | 'invalid' | 'saveError'>('idle')
/** A valid copy that is still to be saved, so trying again needs no new file. */
let importedCopy: Activity | undefined

async function saveImported() {
  const copy = importedCopy
  if (!copy || importState.value === 'saving') return
  importState.value = 'saving'
  try {
    await (await activeStorage()).save(copy)
    importedCopy = undefined
    importState.value = 'idle'
    await router.push({ name: 'edit', params: { id: copy.id } })
  } catch {
    importState.value = 'saveError'
  }
}

/** Adds a copy of an activity from a JSON file exported by the app. */
async function importFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  importState.value = 'idle'
  // Far beyond any real activity; avoids reading a huge file by mistake.
  const imported =
    file.size <= 20_000_000
      ? importActivityJson(await file.text().catch(() => ''))
      : { ok: false as const }
  if (!imported.ok) {
    // Another try with the same file would fail the same way: no retry, another file.
    importState.value = 'invalid'
    return
  }
  importedCopy = imported.activity
  await saveImported()
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(locale.value, { dateStyle: 'medium' })
}

const deletingAccount = ref(false)
const accountDeleteState = ref<'idle' | 'working' | 'error'>('idle')
const accountEmailInput = ref('')
const canConfirmAccountDelete = computed(
  () =>
    Boolean(user.value?.email) &&
    accountEmailInput.value.trim().toLowerCase() === user.value?.email.trim().toLowerCase(),
)

function askDeleteAccount() {
  accountDeleteState.value = 'idle'
  accountEmailInput.value = ''
  deletingAccount.value = true
}

async function confirmDeleteAccount() {
  if (!canConfirmAccountDelete.value || accountDeleteState.value === 'working') return
  accountDeleteState.value = 'working'
  try {
    await deleteAccount()
  } catch {
    accountDeleteState.value = 'error'
    return
  }
  deletingAccount.value = false
  accountDeleteState.value = 'idle'
  accountEmailInput.value = ''
  toasts.success(t('library.accountDeleted'))
  await router.push({ name: 'home' })
}

// Signing in or out switches between the device and the account.
onMounted(load)
watch(() => user.value?.id, load)

const secondaryButton =
  'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-btn border border-line-strong bg-white px-4 text-[15px] font-semibold text-ink hover:border-ink'
</script>

<template>
  <!-- One file chooser behind every "open an editable copy" control. -->
  <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importFile" />

  <div class="flex flex-wrap items-end justify-between gap-4 pt-4">
    <div class="flex min-w-0 flex-col gap-1.5">
      <h1
        ref="heading"
        tabindex="-1"
        class="font-display text-[32px] leading-tight font-extrabold tracking-[-0.02em] sm:text-[40px]"
      >
        {{ t('library.title') }}
      </h1>
      <p class="text-[15px] text-ink-muted">
        <template v-if="user">{{ t('library.inAccount', { email: user.email }) }}</template>
        <template v-else>
          {{ t('library.inBrowser') }}
          <RouterLink
            v-if="cloudEnabled"
            :to="{ name: 'login' }"
            class="font-semibold text-ink underline underline-offset-4"
          >
            {{ t('library.signInHint') }}
          </RouterLink>
        </template>
      </p>
    </div>
    <!-- The empty state offers these same two actions in its own words. -->
    <div v-if="activities?.length !== 0" class="flex flex-wrap gap-2">
      <button type="button" :class="secondaryButton" @click="fileInput?.click()">
        <svg
          class="size-4.5 flex-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v12M7 10l5 5 5-5M5 19h14" />
        </svg>
        {{ t('library.import') }}
      </button>
      <!-- Creating needs a type: the home page lists them. -->
      <RouterLink
        :to="{ name: 'home' }"
        class="inline-flex min-h-11 items-center gap-2 rounded-btn bg-ink px-4.5 text-[15px] font-semibold text-white"
      >
        <svg
          class="size-4.5 flex-none"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        {{ t('library.create') }}
      </RouterLink>
    </div>
  </div>
  <div
    v-if="importState === 'invalid' || importState === 'saveError'"
    class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-row bg-danger-soft px-4 py-2 text-[15px] font-medium text-danger"
    role="alert"
  >
    <p class="flex-[1_1_260px] py-1.5">
      {{ t(importState === 'invalid' ? 'library.importInvalid' : 'library.importSaveError') }}
    </p>
    <button
      v-if="importState === 'invalid'"
      type="button"
      :class="secondaryButton"
      @click="fileInput?.click()"
    >
      {{ t('library.importAnother') }}
    </button>
    <button v-else type="button" :class="secondaryButton" @click="saveImported">
      {{ t('request.retry') }}
    </button>
  </div>

  <div
    v-if="onDevice.length > 0"
    class="mt-5 flex flex-wrap items-center gap-x-3.5 gap-y-3 rounded-row bg-warn-soft px-4 py-3.5 text-warn"
  >
    <svg
      class="size-5.5 flex-none"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </svg>
    <p class="flex-[1_1_260px] text-[15px]">{{ t('library.onDevice', onDevice.length) }}</p>
    <button
      type="button"
      class="min-h-11 cursor-pointer rounded-btn bg-warn px-3.5 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
      :disabled="moveState === 'working'"
      :aria-busy="moveState === 'working'"
      @click="moveToAccount"
    >
      {{ t(moveState === 'working' ? 'library.moving' : 'library.moveToAccount') }}
    </button>
    <p v-if="moveResult" class="w-full text-sm font-medium" role="alert">
      {{
        moveResult.moved === 0
          ? t('library.moveError')
          : t(
              'library.movedPartial',
              { ...moveResult, n: moveResult.total - moveResult.moved },
              moveResult.total - moveResult.moved,
            )
      }}
    </p>
  </div>

  <LoadError
    v-if="
      loader.state.value === 'error' ||
      (loader.state.value === 'loading' && loader.attempts.value > 1)
    "
    class="mt-5"
    :title="t('library.loadError')"
    :safe="t('library.loadSafe')"
    :attempts="loader.attempts.value"
    :busy="loader.state.value === 'loading'"
    @retry="retryLoad"
  >
    <RouterLink :to="{ name: 'home' }" :class="secondaryButton">
      {{ t('play.goHome') }}
    </RouterLink>
  </LoadError>

  <!-- Rows shaped like the list, shown only when the wait is long enough to notice. -->
  <div v-else-if="!activities" aria-busy="true">
    <span class="sr-only" role="status">{{ loader.slow.value ? t('common.loading') : '' }}</span>
    <ul v-if="loader.slow.value" class="mt-5 rounded-card border border-line bg-white">
      <li
        v-for="row in 3"
        :key="row"
        class="flex items-center gap-3.5 px-4 py-3"
        :class="{ 'border-t border-line': row > 1 }"
      >
        <SkeletonBlock class="size-11 flex-none rounded-btn" />
        <span class="flex min-h-11 flex-1 flex-col justify-center gap-2">
          <SkeletonBlock class="h-4 w-1/2" />
          <SkeletonBlock class="h-3 w-1/3" />
        </span>
        <SkeletonBlock class="h-11 w-24 flex-none rounded-btn" />
      </li>
    </ul>
  </div>

  <section
    v-else-if="activities.length === 0"
    class="mt-5 flex flex-col items-center gap-4.5 rounded-[22px] border-2 border-dashed border-line-strong px-6 py-14 text-center"
  >
    <!-- A small stack of cards. Decorative. -->
    <div class="relative h-30 w-45" aria-hidden="true">
      <span class="absolute top-6.5 left-2.5 h-21 w-17.5 -rotate-10 rounded-row bg-[#dbeafe]" />
      <span class="absolute top-6.5 left-25 h-21 w-17.5 rotate-10 rounded-row bg-[#ffedd5]" />
      <span
        class="absolute top-2.5 left-13.75 flex h-22.5 w-17.5 items-center justify-center rounded-row border border-line bg-white shadow-[0_12px_24px_-14px_rgba(17,24,39,0.35)]"
      >
        <AppLogo :size="38" variant="mark" />
      </span>
    </div>
    <h2 class="font-display text-[26px] leading-tight font-bold">{{ t('library.empty') }}</h2>
    <p class="max-w-[460px] leading-normal text-ink-muted">{{ t('library.emptyHint') }}</p>
    <ul class="flex max-w-[720px] flex-wrap justify-center gap-2">
      <template v-for="item in activityCatalog" :key="item.type">
        <li v-if="registry[item.type]">
          <button
            type="button"
            class="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-white py-2 pr-3.5 pl-2 text-sm font-semibold text-ink hover:border-ink"
            @click="create(item.type)"
          >
            <TypeIcon :type="item.type" :size="28" />
            {{ t(`activityTypes.${item.type}.label`) }}
          </button>
        </li>
      </template>
    </ul>
    <button
      type="button"
      class="mt-2 min-h-11 cursor-pointer rounded-btn px-2.5 text-[15px] font-semibold text-ink underline underline-offset-4"
      @click="fileInput?.click()"
    >
      {{ t('library.importHere') }}
    </button>
  </section>

  <ul v-else class="mt-5 rounded-card border border-line bg-white">
    <li
      v-for="(activity, index) in activities"
      :key="activity.id"
      class="flex flex-wrap items-center gap-x-3.5 gap-y-1 px-4 py-3"
      :class="{ 'border-t border-line': index > 0 }"
    >
      <TypeIcon :type="activity.type" />
      <RouterLink
        :to="{ name: 'edit', params: { id: activity.id } }"
        class="flex min-h-11 min-w-0 flex-[1_1_220px] flex-col justify-center gap-0.5 rounded-btn text-ink"
      >
        <span class="truncate font-semibold">{{ titleOf(activity) }}</span>
        <span class="text-sm text-ink-muted">
          {{ t(`activityTypes.${activity.type}.label`) }} ·
          {{ t('library.updated', { date: formatDate(activity.updatedAt) }) }}
        </span>
      </RouterLink>
      <div class="ml-auto flex items-center gap-1.5">
        <RouterLink
          :to="{ name: 'play', params: { id: activity.id } }"
          :class="secondaryButton"
          :aria-label="t('library.playNamed', { title: titleOf(activity) })"
        >
          <svg
            class="size-3.5 flex-none"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z" />
          </svg>
          {{ t('common.play') }}
        </RouterLink>
        <ActionMenu
          :label="t('library.moreActions', { title: titleOf(activity) })"
          :items="menuItems(activity)"
          @select="askDelete(activity)"
        />
      </div>
    </li>
  </ul>

  <section
    v-if="user"
    class="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-card border border-line bg-white px-5 py-4"
  >
    <div class="min-w-0 flex-1 space-y-1">
      <h2 class="font-display text-base font-bold text-ink">
        {{ t('library.accountTitle') }}
      </h2>
      <p class="text-sm text-ink-muted">
        {{ t('library.accountDescription', { email: user.email }) }}
      </p>
    </div>
    <button
      type="button"
      class="min-h-11 cursor-pointer rounded-btn border border-danger/30 bg-white px-4 text-sm font-semibold text-danger hover:border-danger hover:bg-danger-soft"
      @click="askDeleteAccount"
    >
      {{ t('library.deleteAccount') }}
    </button>
  </section>

  <ConfirmDialog
    :open="deleting !== undefined"
    :title="deleting ? t('library.confirmDelete', { title: titleOf(deleting) }) : ''"
    :confirm-label="t('library.deleteConfirm')"
    :cancel-label="t('library.deleteCancel')"
    :busy="deleteState === 'working'"
    @confirm="confirmDelete"
    @cancel="deleting = undefined"
  >
    <p>{{ t('library.deleteWarning') }} {{ t('library.deleteNote') }}</p>
    <p v-if="deleteState === 'error'" class="mt-2 font-medium text-danger" role="alert">
      {{ t('library.deleteError') }}
    </p>
  </ConfirmDialog>

  <ConfirmDialog
    :open="deletingAccount"
    :title="t('library.deleteAccountTitle')"
    :confirm-label="
      accountDeleteState === 'working'
        ? t('library.deletingAccount')
        : t('library.deleteAccountConfirm')
    "
    :cancel-label="t('library.deleteCancel')"
    :busy="accountDeleteState === 'working'"
    :confirm-disabled="!canConfirmAccountDelete"
    @confirm="confirmDeleteAccount"
    @cancel="deletingAccount = false"
  >
    <p>{{ t('library.deleteAccountWarning') }}</p>
    <label class="mt-3 block space-y-1.5 text-sm font-medium text-ink">
      <span>{{ t('library.deleteAccountPrompt', { email: user?.email ?? '' }) }}</span>
      <input
        v-model="accountEmailInput"
        type="email"
        autocomplete="off"
        spellcheck="false"
        :placeholder="user?.email"
        class="w-full rounded-btn border border-line-strong bg-white px-3 py-2 text-[15px] text-ink focus:border-ink focus:outline-none"
      />
    </label>
    <p v-if="accountDeleteState === 'error'" class="mt-2 font-medium text-danger" role="alert">
      {{ t('library.deleteAccountError') }}
    </p>
  </ConfirmDialog>
</template>
