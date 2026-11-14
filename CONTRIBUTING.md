# Contributing

Thanks for helping. This is a small project with a simple goal: a free tool,
with no account required, to create interactive learning activities.

The two contributions that help most are **translations** and **new activity
types**. Both are described below. Bug reports and fixes are welcome too.

You can write issues and pull requests in Spanish or English.

## Setup

You need Node.js and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm dev        # http://localhost:5173
```

Before opening a pull request:

```sh
pnpm format     # Prettier
pnpm lint       # ESLint
pnpm test       # Vitest
pnpm build      # type check + production build
```

The app works fully without a backend. You only need Supabase if you touch
accounts or sharing; see "Accounts and sharing" in the [README](README.md).

## Add a language

A language takes three files. No other code changes are needed.

1. **`src/core/types.ts`** — add the language to `LANGUAGES`, with its
   [two-letter code](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes)
   and the name the language gives itself:

   ```ts
   export const LANGUAGES = {
     es: 'Español',
     en: 'English',
     pt: 'Português',
   } as const
   ```

2. **`src/i18n/pt.json`** — copy `src/i18n/es.json` and translate the values.
   Keep the keys and anything inside `{braces}` as they are. Texts with `|`
   hold singular and plural forms, in that order.

3. **`src/player/strings.ts`** — add a `pt` block with the texts shown inside
   the activities themselves. They live apart because activities are also
   exported as standalone files that do not include the rest of the app.

Then run `pnpm build` and `pnpm test`. The type checker tells you if step 3 is
missing, and the tests list any text that is missing from your `.json`.

Activities are written by their authors in whatever languages they choose, so
adding a language also lets people write activities in it.

## Add an activity type

Each type lives in its own folder under `src/activities/`. Look at
`true-false` for the simplest complete example.

1. **Describe its content** in `src/core/types.ts`: add the type to
   `ACTIVITY_TYPES`, write its content interface and add it to
   `ContentByType`. Texts the author writes are `LocalizedText`; images are a
   string property named `image`.
2. **Validate it** in `src/core/validate.ts`: add its schema to
   `contentSchemas`, and one valid and one invalid sample to
   `src/core/validate.test.ts`.
3. **Create the folder** `src/activities/<type>/` with:
   - `defaults.ts` — `createDefaultContent()`, what a new activity starts with.
   - `Editor.vue` — receives the content as `v-model` and the `locale` being
     written.
   - `Player.vue` — receives `activity`, `locale` and `strings`.
4. **Register it** in `src/activities/registry.ts` and add its icon to
   `src/activities/catalog.ts`.
5. **Add its texts**: name and description under `activityTypes` and the
   editor labels in every `src/i18n/*.json`; anything the player says in
   `src/player/strings.ts`.
6. **Optional but expected for a complete type**: spreadsheet import in
   `src/activities/csvImport.ts` and a printable version in
   `src/components/PrintSheet.vue`.

That is all: the home page, the editor, the preview, storage, sharing and the
HTML export pick the new type up from the registry.

### Rules for players

A `Player.vue` ends up inside exported HTML files that must work offline, so:

- **Props only.** No `vue-i18n`, router, stores or imports from the app. Only
  `src/core` and `src/player` may be imported.
- **No colours of its own.** Use the `--player-*` CSS variables so every theme
  works, and the shared `ap-*` classes for buttons, hints and feedback.
- **Never `v-html`.** Activity text is written by strangers.
- **Usable without dragging.** Anything that can be dragged must also work by
  tapping (select, then place) and with the keyboard.
- **Small.** `pnpm build` fails if a player bundle goes over 150 KB.

## Tests

Tests cover logic, not pixels: validation, the puzzle generators, the format
migration, import and export. Interface changes are checked by hand. If you
change something in `src/core`, add or update its test.

If you change `supabase/migrations`, run `scripts/check-access.mjs` against a
local Supabase (instructions at the top of the file). It checks who can read
and write what.

## Changing the saved format

Activities are stored as JSON, on people's devices and in exported files.
A change to that shape needs a new `SCHEMA_VERSION` and a step in
`src/core/migrate.ts`, with tests, so existing activities keep opening.
Please open an issue first.

## Commits and pull requests

- [Conventional Commits](https://www.conventionalcommits.org) in English:
  `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.
- One topic per pull request, with tests and texts alongside the code.
- Say how you checked it by hand, and on which browser.

## License

By contributing you agree that your contribution is licensed under the
project's license: [AGPL-3.0-or-later](LICENSE) with the
[additional permission](LICENSE-EXCEPTION.md) for exported activities.
