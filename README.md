# Creador de actividades

Free, open source web tool to create interactive learning activities, play them,
print them and export them as standalone HTML files. No account required.

Project status and roadmap: see [`PLAN-creador-actividades.md`](PLAN-creador-actividades.md) (in Spanish).

## Development

Requires Node.js and pnpm.

```sh
pnpm install
pnpm dev      # start the dev server
pnpm test     # run unit tests
pnpm lint     # check code with ESLint
pnpm format   # format code with Prettier
pnpm build    # type-check and build for production
```

## Accounts and sharing (optional)

Without any configuration the app keeps everything in the browser. Accounts,
cloud storage and sharing by link turn on when the build has the settings of a
[Supabase](https://supabase.com) project (see `.env.example`).

Local development against a local Supabase (needs Docker):

```sh
pnpm dlx supabase start                      # starts it and applies supabase/migrations
pnpm dlx supabase status -o env              # prints API_URL and ANON_KEY for .env.local
eval "$(pnpm dlx supabase status -o env)" && node scripts/check-access.mjs   # checks the access rules
```

Sign-in emails sent locally are caught at http://127.0.0.1:54324.

For a hosted project: apply `supabase/migrations` to it, add your site URL to the
allowed redirect URLs in its Auth settings, and set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` in the hosting dashboard.

Supabase pauses free projects after a week without activity. The small
Cloudflare Worker in `workers/keep-alive` queries the database once a day to
prevent that. Put your project URL and publishable key in its
`wrangler.jsonc` and deploy it:

```sh
pnpm dlx wrangler login
pnpm dlx wrangler deploy --config workers/keep-alive/wrangler.jsonc
```

## License

[AGPL-3.0-or-later](LICENSE), with an [additional permission](LICENSE-EXCEPTION.md)
for exported activities: the HTML files you export are yours to use and share freely.
