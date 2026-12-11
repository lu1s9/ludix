# Ludix

A free, open source web tool to create interactive learning activities, play
them, print them and export them as standalone HTML files. No account required.

**Try it: https://ludix.mx**

Ludix combines playful learning (_lúdico_) with **X** as a symbol of exchange,
connection and open knowledge — an open space designed to make studying
practical, free and barrier-free.

![The editor with a live preview of a crossword](docs/screenshots/editor.jpeg)

## What it does

- **Seven activity types**: multiple choice, true or false, matching, memory
  game, grouping, word search and crossword.
- **Works without an account.** Activities are saved in your browser as you type.
- **Export to HTML.** One file that works offline, with a double click, on any
  device. Host it anywhere or embed it in your site.
- **Print.** Every activity has a worksheet version with an optional answer sheet.
- **Import** questions and word lists from a spreadsheet, or a whole activity
  from a JSON file.
- **Bilingual activities**, with a language switch for the player.
- **Themes**, including a dark one.
- **Optional account** to save to the cloud and share an activity with a link.
- The interface is available in Spanish and English.

|                                          |                                                     |
| ---------------------------------------- | --------------------------------------------------- |
| ![Home page](docs/screenshots/home.jpeg) | ![Printable worksheet](docs/screenshots/print.jpeg) |

## Principles

- Free, with every feature available to everyone. No paid plans, no ads.
- An account never unlocks features; it only adds cloud storage and sharing.
- What you create is yours. Exported activities are your own files.

## Development

Requires Node.js and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev      # start the dev server at http://localhost:5173
pnpm test     # run unit tests
pnpm lint     # check code with ESLint
pnpm format   # format code with Prettier
pnpm build    # type-check and build for production
```

Built with Vue 3, TypeScript, Vite and Tailwind CSS. Where things are:

| Path                          | What it holds                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------ |
| `src/core`                    | Logic with no interface: types, validation, storage, export, puzzle generators |
| `src/activities/<type>`       | The editor and the player of each activity type                                |
| `src/player`                  | What goes inside exported files: the player frame and its texts                |
| `src/pages`, `src/components` | The app around them                                                            |
| `src/i18n`                    | Interface texts, one file per language                                         |
| `supabase`, `src/cloud`       | The optional backend: database rules and its client                            |

## Contributing

Translations and new activity types are especially welcome, and both are
designed to be easy to add. See [CONTRIBUTING.md](CONTRIBUTING.md).

The roadmap and the reasoning behind the main decisions are in
[`PLAN-creador-actividades.md`](PLAN-creador-actividades.md) (in Spanish).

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
`VITE_SUPABASE_ANON_KEY` (the project's publishable key) in the hosting dashboard.

Supabase pauses free projects after a week without activity. The small
Cloudflare Worker in `workers/keep-alive` calls the `heartbeat` database
function once a day (updating a single row in `public.keep_alive`) to prevent
that. Put your project URL and publishable key in its `wrangler.jsonc` and
deploy it:

```sh
pnpm dlx wrangler login
pnpm dlx wrangler deploy --config workers/keep-alive/wrangler.jsonc
```

## Security

Please report vulnerabilities privately; see [SECURITY.md](SECURITY.md).

## License

[AGPL-3.0-or-later](LICENSE), with an [additional permission](LICENSE-EXCEPTION.md)
for exported activities: the HTML files you export are yours to use and share freely.
