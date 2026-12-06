# Code audit

A full audit of Groundwork before v1.0: clean code, no known bugs, the tightest security a local-first desktop app can reasonably have, and KISS applied app-wide without giving up performance or features.

This file is the **plan**. Findings go in `docs/audit-2026-11.md` (one report per audit run). Nothing in the code changes during the audit itself: we find, write down, review together, then fix in batches.

## Where we start

What already runs, and when:

| Check | `npm run release` runs it | Notes |
|---|---|---|
| `typecheck` (tsc strict) | yes | |
| `lint` (eslint, `no-console`) | yes | `src-tauri/` ignored; no type-aware rules |
| `test` (Vitest, 47 test files) | yes | |
| `test:e2e` (Playwright smoke) | **no** | run by hand |
| Rust: `cargo clippy`, `cargo test` | **no** | 800 lines, mostly `backup.rs` (zip/unzip) |
| Dependency vulnerabilities (`npm audit`, `cargo audit`) | **no** | |
| Dead code / unused exports / unused deps | **no** | |

Size: ~30,000 lines of TypeScript across 24 feature folders, 800 lines of Rust, 23 runtime npm dependencies, 4 Rust crates (+ tauri-build).

## Severity

| Level | Meaning | Fix before |
|---|---|---|
| **Critical** | Data loss or corruption, code execution, reaching files outside the plan folder | next release, immediately |
| **High** | Wrong data shown or saved, a crash on realistic input, a real security weakness | next release |
| **Medium** | Edge-case bug, a convention broken in a way that will bite later, noticeable slowness | v1.0 |
| **Low** | Cleanup, duplication, small simplification | when the area is next touched |
| **Nit** | Style, naming, wording | optional |

Each finding records: ID (`A-01`…), severity, area, `file:line`, what is wrong, how it fails (a concrete input or step), proposed fix, rough effort.

## Phase 0 — Baseline

Run everything that exists and record the results, so the audit starts from a known state:

1. `typecheck`, `lint`, `test`, `test:e2e`, `build` — all must pass; record test counts and times.
2. `cargo clippy --all-targets -- -D warnings` and `cargo test` in `src-tauri/`.
3. Production bundle: total size, size per chunk, confirm pdf.js is a separate lazy chunk.
4. `npm audit` and `cargo audit` (needs a one-time `cargo install cargo-audit`; see Decisions).
5. `npm outdated` / `cargo outdated` — record only; upgrading is a separate decision.

## Phase 1 — Security

Threat model, kept realistic: Groundwork has no server, no accounts and no network code of its own. What can be hostile is **input**: the plan folder (synced by iCloud/Dropbox/a NAS, so other devices and other software write to it), backup zips restored from anywhere, PDFs and photos the user adds, rich text pasted from the web, and URLs typed or pasted into contacts and references. The goal is that none of these can read or write outside the plan folder, run code, or corrupt the plan.

Read line by line:

1. **Tauri capabilities** (`src-tauri/capabilities/default.json`). Each permission justified and as narrow as it can be. Specifically: the `fs:allow-*` commands and how the runtime scope is set (`src/lib/tauri/fsScope.ts`); `opener:allow-open-url` allowing plain `http://`; `opener:allow-open-path` on `**/*.ics` (any `.ics` anywhere); `allow-reveal-item-in-dir` unscoped.
2. **CSP** (`tauri.conf.json`). `style-src 'unsafe-inline'` and `dangerousDisableAssetCspModification` — are they still needed, and what do they expose.
3. **Restore from backup** (`backup.rs`). Zip-slip (`../` and absolute paths in entry names), symlink entries, zip bombs (size and entry-count limits), duplicate entries, partial restore on failure, and that restore can only ever write into a new folder.
4. **Paths built from data.** Every place an ID, filename or sidecar field read from JSON becomes part of a file path (`src/lib/schema/planPaths.ts`, `src/lib/storage/paths.ts`, photos, attachments, maps). A hand-edited or synced `"id": "../../x"` must not escape the plan folder. Zod schemas should reject it, not just the path code.
5. **HTML rendering.** The two `dangerouslySetInnerHTML` uses (`PrintRichText.tsx`, `ActionsPrint.tsx`) and TipTap's paste handling: can stored rich text carry script, event handlers, `javascript:` links or remote images into the print view?
6. **Links.** Every place a user-entered URL is opened or rendered as a link: scheme allow-list (`https`, `http`, `mailto`, `tel`), no `javascript:`/`file:`.
7. **PDF handling.** pdf.js version against known CVEs, `isEvalSupported: false`, worker loaded from the bundle, PDF text extraction for search on hostile PDFs.
8. **Calendar export.** `.ics` generation escapes text properly (line folding, commas, semicolons, newlines) so a goal title cannot break or inject into the file.
9. **Release script** (`scripts/release.mjs`). Secrets only from the keychain, nothing secret echoed to the terminal or committed, the real-plan backup happens before install, and every shell call uses argument arrays (no string-built commands).
10. **Dev/real separation.** Dev builds can't reach `org.groundwork.desktop`'s settings or the real plan folder; `browserShim.ts` cannot be active in a release build.
11. **Dependencies.** `npm audit`, `cargo audit`, and a quick look at each runtime dependency's maintenance status.

## Phase 2 — Correctness and data integrity

The plan is the user's years of work. This phase gets the most attention.

1. **Storage adapter.** Every write is temp-file-then-rename (including sidecars and binaries), temp files cleaned up on failure, no feature code touches Tauri fs directly (`grep` for `@tauri-apps/plugin-fs` outside `src/lib/`). `FolderAdapter` and `InMemoryAdapter` both pass the same contract tests and behave the same on errors.
2. **Errors are values.** Find every `throw`, every `await` without handling, every `.catch` that swallows. A storage failure must reach the user in plain words, never vanish.
3. **Validation on read.** Every JSON read goes through Zod; what happens with a file that fails validation (shown to the user, never overwritten with defaults).
4. **Migrations.** Each one explicit, versioned, shown to the user, tested with a real old file; nothing silently rewrites data on load.
5. **Concurrency.** Two saves in flight to the same file; save in progress while switching plans; debounced save lost on quit or navigation; a store write landing in the wrong plan after a switch.
6. **Sync conflicts.** What the app does with `zones 2.json`, `.icloud` placeholders, a file changed on disk by another device while open.
7. **Dates.** Plan dates, seasons, reminders and the timeline across time zones, DST changes and year boundaries (`planDate.ts`, `reviewRules.ts`, reminders).
8. **Cross-references.** Deleting a zone, goal, photo point or contact that other records point to (`zoneIds`, `sources[]`, `pointIds`, `note:<id>`): no dangling IDs, no crash on reading one.
9. **Big plans.** Backup over 4 GB, hundreds of photos, large PDFs — no full-file reads into memory where streaming is needed.
10. **Shim parity.** Every Tauri command has a matching `browserShim.ts` case that behaves the same, so smoke tests mean something.

## Phase 3 — KISS and clean code

1. **Dead code.** Unused files, exports, dependencies and CSS classes (a one-off `npx knip` run — not added to the project; see Decisions).
2. **Duplication.** Near-identical form, list and print components across features that could share one piece — but only where a second copy already exists (CLAUDE.md's promotion rule), not speculatively.
3. **Over-built code.** Abstractions with one user, options nobody passes, generic code for one case. The question for each: would deleting it make the app worse?
4. **Large files.** Components over ~300 lines and functions over ~60 lines, each judged on whether splitting would make it simpler or just more scattered.
5. **Conventions** from CLAUDE.md: no `any` without `@ts-expect-error`, no `console.*`, no direct `invoke()` outside `src/lib/tauri/`, one component per file, feature folders own their code, Tailwind only (no stray CSS), shadcn/ui first.
6. **Dependencies.** Is each of the 23 still pulling its weight; anything used for one small function.
7. **Docs vs code.** CLAUDE.md, `docs/*.md` and ROADMAP.md describe what the code actually does (CLAUDE.md asks to be "honest about how the code actually is"). Stale docs are findings.

## Phase 4 — Performance

Measured, not guessed. Only fix what a user could notice.

1. **Startup.** Time from launch to the Overview with the sample plan; files read on load; anything loaded that the first screen doesn't need.
2. **Bundle.** What is in the main chunk; pdf.js, TipTap and the print view lazy where they can be.
3. **Re-renders.** Zustand selectors that subscribe to whole stores; typing in a field re-rendering the page (React DevTools profiler in the browser preview).
4. **Photos and maps.** Full-size images where thumbnails would do; object URLs revoked; memory after scrolling through many photos.
5. **Search.** Cost of searching attachment PDF text as the plan grows.

## Phase 5 — Accessibility and UI conventions

1. Every page reachable and usable by keyboard alone; visible focus; focus moves sensibly after dialogs and saves.
2. Every input labelled; every image with alt text; headings in order (the heading scale from v0.15.0).
3. Contrast of the palette in `docs/design-notes.md` against WCAG AA.
4. Copy follows the voice rules (plain, specific, no "Submit"/"Empty state").
5. Print view: every plan section present and correct with the sample plan.

## Phase 6 — Tests and the release gate

1. **Gaps** in the tricky logic CLAUDE.md names: storage, migrations, schema validation, date math, plus backup/restore in Rust.
2. **Weak tests:** ones that can't fail, test the mock, or snapshot everything.
3. **Smoke tests:** do they cover the main flows of each v1.0 section; any flakiness.
4. **The release gate.** Proposal (see Decisions): `npm run release` also runs `test:e2e`, `cargo clippy` and `cargo test`, and a new `npm run audit` runs the automated parts of this plan (dependency audit, dead-code check) on demand.

## How the work is done

- Phases 0 and the automated parts of 1, 3 and 6 first — cheap, and they point the manual reading.
- **Line-by-line reading** for the high-risk code: `src/lib/storage/`, `src/lib/schema/`, `src/lib/tauri/`, `src-tauri/`, `scripts/release.mjs`, backup/restore, and anything that renders HTML or opens links.
- **Targeted sweeps** (grep plus reading what turns up) for everything else, feature folder by feature folder.
- Every finding is checked before it goes in the report: a reproduction, a failing test or a clear code path. No "might be a problem" entries without saying so.
- Never touches the real plan folder; dev data and the sample plan only.

## Output

1. `docs/audit-2026-11.md`: summary table by severity, then findings grouped by phase.
2. We review it together and choose what to fix.
3. Fixes land in batches (Critical/High first), each with a test that would have caught it, then a release.
4. This plan is updated with anything that should be checked on every future audit.

## Decisions

1. **One-off tools.** Run `npx knip` (dead code) and `cargo install cargo-audit` (Rust advisories) without adding either to `package.json`? Proposed: yes — nothing ships, nothing to maintain.
2. **Release gate.** Add `test:e2e`, `cargo clippy` and `cargo test` to `npm run release`? Proposed: yes — release gets slower by about a minute.
3. **Repeatable audit.** Add `npm run audit` (npm audit + cargo audit + knip) and run the full manual audit before each major version? Proposed: yes for the script, full audit before v1.0 and v2.0.
4. **Fix during or after.** Proposed: after — report first, fix in reviewed batches. Exception: a Critical finding is raised with you as soon as it's found.
