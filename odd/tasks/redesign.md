# Visual redesign

Objective: apply the redesign in `docs/redesign/HANDOFF.md` without changing behaviour except where it says **[NUEVO]**.
Branch: `redesign` (merged to `main` only when complete). Delivery: single branch, one commit group per phase.
Runner: `pnpm lint`, `pnpm test`, `pnpm build` (the build prints each player's size; limit 150 KB).

## Specs

The specification is `docs/redesign/HANDOFF.md` (source of truth); behaviour questions are settled by `docs/FUNCIONALIDADES.md`. Mockups in `docs/redesign/mockups/` are visual reference only.

- S1 — HANDOFF §0 Principios and §1 Tokens.
- S2 — HANDOFF §3 Reproductor, estilo Bloques.
- S3 — HANDOFF §2 Inicio.
- S4 — HANDOFF §2 Editor.
- S5 — HANDOFF §2 Mis actividades.
- S6 — HANDOFF §4 Estados de las peticiones.
- S7 — HANDOFF §5 Campos and §7 Límites.
- S8 — HANDOFF §6 Carga masiva de imágenes.
- S9 — HANDOFF §2 Imprimir and Iniciar sesión.
- S10 — HANDOFF §8 Textos que cambian (added with the phase that uses them).

## Tasks

- [x] T1 (S1) Base: tokens, fonts, TypeIcon, logo, header — inline — ffe53a2..392b822
- [x] T2 (S2, S10) Player: Bloques style in the 7 types, themes, final screen — delegated (context backstop) — 2c3cf0b
- [x] T3 (S3, S10) Home — inline — fb1e5dd
- [x] T4 (S4, S10) Editor: top bar, Share panel, compact general data, theme swatches, compact rows — delegated (parallel with T2, T5) — 4f628ee
- [x] T5 (S5, S10) My activities: ⋯ menu, delete confirmation, empty state — delegated (parallel) — d00adf1
- [x] T6 (S6, S10) States: useRequest, useAutosave with retries, toasts, skeletons — delegated (parallel with T9) + independent verifier (risk items 1, 4) — f2fef53
- [x] T7 (S7, S10) Fields and limits — delegated (context backstop) — babfcce
- [x] T8 (S8, S10) Bulk image upload (Memory and Matching) — delegated (context backstop) — see git log
- [x] T9 (S9, S10) Print and Sign in — delegated (parallel with T6) — 3072647

## Log

- L1 (2026-11-15, user): "Lee @docs/redesign/HANDOFF.md. Implementa solo la fase 1 (base: tokens, fuentes, TypeIcon, logo y encabezado). Antes de escribir código, revisa cómo está organizado el proyecto y dime en 5 líneas qué archivos vas a tocar. No cambies comportamiento. Al terminar, dame los commits en Conventional Commits."
- L2 (2026-11-15, user): "continuemos con las siguientes fases. hay que mover el rediseño a una rama hasta que este completo."
- L3 (2026-11-15): T1 done. Deviations: Night theme tokens deferred to T2 (new tint equals fill, which would hide the selected state in the old players); type colours live only in `src/core/typeIcons.ts`; Editor width 1360 px deferred to T4. Native review declined by the user for T1.
- L4 (2026-11-15): commits moved to branch `redesign`; local `main` reset to `origin/main` (e89930c). The handoff commit 2217364 was never pushed and now lives on the branch.
- L5 (2026-11-15): T2–T5 and T9 checked in the browser by the parent (home, editor, share panel, library list/menu/delete dialog, login, crossword print sheet). Not checked: real printing, answer sheet toggle, touch devices, screen readers.
- L6 (2026-11-15): T6 verifier found two blockers (edits during an in-flight upload not kept in the browser; a stale left-over pending copy could overwrite newer account work). One correction batch fixed both with tests; recheck passed. Account path not exercised against Supabase. Open advisory: `loadWithPending` rejects when the left-over upload fails even if the account can be read, so an activity whose pending copy the server keeps refusing cannot be opened (no data lost). Other advisories: pending copy of an activity deleted on another device is re-uploaded; no request timeout on uploads. `docs/FUNCIONALIDADES.md` not yet updated for the new texts.
- L7 (2026-11-15): T7 and T8 done and spot-checked in the browser by the parent (word-search editor; bulk upload of 3 generated PNGs into Memory). T7 notes: multiple-choice and true-false players skip nothing, so those editors never say "no aparece al jugar"; minimums in `limits.ts` are not enforced; alt text for images left out (would change the stored format). T8: window-level drag/paste handlers have no automated test (no DOM test environment). Final run: lint clean, 318 tests, build OK, players 74.6–77.4 KB. Native review declined by the user at each stop. Still unverified: account path against Supabase, real printing, touch devices, Safari/Firefox, screen readers. `docs/FUNCIONALIDADES.md` not updated for the redesign.
- L8 (2026-11-15, user): "si, levanta supabase local y prueba el flujo con cuenta". Walked in Chrome against local Supabase: sign-in, save with images, offline and reconnect, server down with 2/5/15 s retries, reload with a left-over copy, stale left-over copy vs newer account copy (account wins), shared link played signed out, move to account. All passed. Found: a server that accepts the connection and never answers left the Editor on "Guardando…" for ever (no upload timeout).
- L9 (2026-11-15, user): "si, corrige las observaciones." Fixed both, test-first: uploads give up after 30 s and cancel the request (`saveWithin` in `src/core/pendingSync.ts`; `ActivityStorage.save` takes an optional `signal`, honoured by the cloud storage); `loadWithPending` now returns `{ activity, unsynced }`, rejects only when the account cannot be read, and opens a newer left-over copy as unsynced when the account will not take it. RED: 8 failing tests in `pendingSync.test.ts`; GREEN: 321 tests. Checked in Chrome against local Supabase: hung server → retry status at 31 s, then saved once it answered; writes revoked → the copy opens, shows "No se pudo guardar" with Reintentar, and saves after access returns. Reads still have no timeout.
- L10 (2026-11-15, user): "corrijamos y actualicemos lo que tengamos pendiente". Done: every account request has a 30 s time limit (`src/cloud/timeout.ts`, 0d2b1e1; unit-tested, not exercised against Supabase); block borders raised to 3:1 (`#7C8BA1` light, `#64748B` Night, a deliberate departure from the handoff tokens) and the play card fitted to the player (1b2a000); optional image description `imageAlt` used as alternative text (e04a4be; additive format change, independent verifier found no blocker; a tab still running the old build strips the key on save); `docs/FUNCIONALIDADES.md` rewritten for the current product. Final run: lint clean, 378 tests, build OK. Left open on purpose: a pending copy of an activity deleted on another device is uploaded again (needs the account to remember deletions); `docs/screenshots/` predate the redesign.
- L11 (2026-11-15): Exercised the request time limit live against local Supabase with the gateway paused. Found that the Supabase client repeats a failed read three times, so the load error took about two minutes instead of 30 s. Fixed test-first: the timeout now ends as an `AbortError`, which the client does not repeat (e302d81). Live: My activities shows the load error at 29 s and Reintentar recovers once the server answers. Play card checked in the browser. `docs/screenshots/` retaken with the new design.

