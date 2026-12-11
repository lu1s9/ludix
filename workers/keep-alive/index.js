// Supabase pauses free projects after a week without activity, which would
// break shared links. This Worker invokes public.heartbeat() once a day to
// perform a rate-limited write on public.keep_alive and keep the database awake.
//
// Deploy with: pnpm dlx wrangler deploy --config workers/keep-alive/wrangler.jsonc

async function ping(env) {
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/heartbeat`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_KEY,
      Authorization: `Bearer ${env.SUPABASE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  })
  const text = await response.text()
  if (!response.ok) {
    console.error(
      JSON.stringify({
        event: 'supabase_heartbeat_failed',
        status: response.status,
        body: text.slice(0, 500),
      }),
    )
    // Thrown errors show up as failed runs in the Cloudflare dashboard.
    throw new Error(`Supabase answered ${response.status}: ${text}`)
  }
  console.log(
    JSON.stringify({
      event: 'supabase_heartbeat_ok',
      status: response.status,
      touchedAt: text,
    }),
  )
}

export default {
  async scheduled(_controller, env) {
    await ping(env)
  },
}
