// Supabase pauses free projects after a week without activity, which would
// break shared links. This Worker runs one small query a day to keep it awake.
//
// Deploy with: pnpm dlx wrangler deploy --config workers/keep-alive/wrangler.jsonc

async function ping(env) {
  // Asks for an activity that does not exist: a real query, no data returned.
  const response = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_public_activity`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ activity_id: '00000000-0000-0000-0000-000000000000' }),
  })
  if (!response.ok) {
    // Thrown errors show up as failed runs in the Cloudflare dashboard.
    throw new Error(`Supabase answered ${response.status}: ${await response.text()}`)
  }
}

export default {
  async scheduled(_controller, env) {
    await ping(env)
  },
}
