# Changelog

One short note per phase. See `PLAN-creador-actividades.md` for the roadmap.

## v0.5.0 — Phase 5: polish for V1

- Five visual themes.
- Bilingual activities, with a language switch in the player.
- Import from a spreadsheet or CSV file, and from JSON; download as JSON.
- Printable worksheets with an optional answer sheet.
- Home page explaining the project; page titles, skip link and other accessibility fixes.
- Stored format version 2 (title and instructions per language), with automatic upgrade of older activities.

## v0.4.0 — Phase 4: accounts, cloud and sharing

- Optional accounts with a sign-in link by email; activities are saved to the cloud.
- Activities on the device can be moved to the account after signing in.
- Share by link (`/play/:id`) and hosted embed (`/embed/:id`).
- Everything keeps working without an account or a configured backend.
- A daily Cloudflare Worker keeps the free Supabase project from being paused.

## v0.3.0 — Phase 3: the remaining activities

- Six new activity types: true or false, matching, memory game, grouping, word search and crossword.
- Word search and crossword generators; the generated puzzle is saved with the activity.
- Grouping and word search work by dragging or by tapping, and with the keyboard.
- Every type can be exported as a standalone HTML file.

## v0.2.0 — Phase 2: standalone HTML export

- "Download HTML" exports an activity as a single file that works offline, with a double click and no server.
- "Embed code" builds an iframe snippet for an exported file you host yourself.
- A separate, lightweight player bundle is built per activity type (65 KB for multiple choice).

## v0.1.0 — Phase 1: first activity end to end

- Multiple choice: editor with questions, options, correct answers and optional images.
- Player with feedback, final score and restart, shown as a live preview while editing.
- Activities are saved automatically in the browser (IndexedDB) and survive a reload.
- "My activities" page to play, edit and delete activities.

## v0.0.0 — Phase 0: base

- Project scaffold: Vite, Vue 3, TypeScript, Tailwind, Vue Router and vue-i18n.
- Bilingual (ES/EN) home page listing the planned activity types.
- Activity data contract with validation.
- AGPL-3.0 license with an exception for exported activities.
- Deployed on Cloudflare Pages.
