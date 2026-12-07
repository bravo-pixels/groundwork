# CLAUDE.md

This file is read by Claude Code at the start of every session. Keep it terse, current, and honest about how the code actually is — not how we wish it were.

## What Groundwork is

A desktop application for rural landowners to create and maintain a Land Steward Property Management Plan. Built as the digital counterpart to a paper-based planning process taught by the OSU Extension Land Steward Program. See `VISION.md` for the full framing.

Read `VISION.md` and `ROADMAP.md` if you have not already. They set the scope for what belongs in the app and what does not.

## Tech stack

- **Shell:** Tauri 2.x (Rust + system webview)
- **UI:** React 18 + TypeScript
- **Build:** Vite
- **Styling:** Tailwind CSS
- **Components:** shadcn/ui (copied into `src/components/ui/`, owned outright — not a dependency)
- **Rich text:** TipTap
- **Icons:** Lucide React
- **Routing:** React Router
- **State:** Zustand (single store per domain: plan, ui, settings)
- **Forms:** React Hook Form + Zod for validation
- **Mapping (planned, v1.1 — not a dependency yet):** Leaflet + react-leaflet, NAIP tiles
- **PDF rendering (PDF maps):** pdf.js (`pdfjs-dist`), loaded lazily — only when a PDF map is shown
- **Printing / PDF:** a print view (`/print`) + the system print dialog, whose *Save as PDF* is the PDF export — no PDF library (`docs/printing.md`). New plan sections add their print component when built.

The Rust side stays minimal. It handles: folder picker, file I/O, zipping and unzipping backups (`docs/backup.md`; plans can pass 4 GB), remembering the window's size and position (the window-state plugin), and auto-update (`docs/updates.md`). Reminders are in-app, not system notifications (`docs/reminders.md`). Do not push logic into Rust that could live in TypeScript.

## Repository layout

```
groundwork/
├── src/                       # React + TypeScript app
│   ├── components/
│   │   ├── ui/                # shadcn/ui primitives — owned code
│   │   └── ...                # feature components
│   ├── features/              # one folder per feature area
│   │   ├── property/
│   │   ├── description/
│   │   ├── map/
│   │   ├── values/
│   │   ├── vision/
│   │   ├── assessments/
│   │   ├── goals/
│   │   ├── actions/
│   │   ├── timeline/
│   │   ├── reminders/
│   │   ├── calendar/
│   │   ├── photos/
│   │   ├── notes/
│   │   ├── reviews/
│   │   ├── overview/
│   │   ├── help/
│   │   ├── contacts/
│   │   ├── references/
│   │   ├── attachments/
│   │   ├── backup/
│   │   ├── plans/
│   │   ├── settings/
│   │   └── export/
│   ├── lib/                   # shared utilities
│   │   ├── storage/           # StorageAdapter interface + implementations
│   │   ├── schema/            # Zod schemas for the data model
│   │   └── tauri/             # TypeScript wrappers for Tauri commands and plugins
│   ├── stores/                # Zustand stores
│   ├── routes/                # top-level page components
│   ├── styles/
│   └── main.tsx
├── src-tauri/                 # Rust side
│   ├── src/
│   │   ├── main.rs
│   │   ├── lib.rs             # app setup; registers the commands
│   │   └── commands/          # commands exposed to the frontend
│   ├── Cargo.toml
│   └── tauri.conf.json
├── program-resources/         # static JSON — the shipped Land Steward canon
├── docs/                      # dev notes, architecture decisions
├── VISION.md
├── CLAUDE.md
├── README.md
├── CONTRIBUTING.md
├── ROADMAP.md
└── package.json
```

## Data model

The user's plan is a folder on disk (the "plan folder") containing structured JSON files plus binary assets. The user chooses this folder on first launch; the app keeps a list of them, one folder per plan (`docs/plans.md`). It can live anywhere — local disk, iCloud Drive, Dropbox, a NAS mount — and their own sync software handles cross-device sync.

Plan folder layout (per property):

```
<plan-folder>/
├── groundwork.json                    # index: the properties in this plan, and the newest app version that opened it
└── properties/
    └── <property-id>/
        ├── property.json              # cover page + property information
        ├── description.json           # property description (optional section)
        ├── vision.json
        ├── values.json                # Worksheet 1 responses
        ├── zones.json                 # list of zones
        ├── maps.json                  # the maps, in order, with captions
        ├── maps/
        │   └── <uuid>.png / .jpg / .pdf  # uploaded maps, stored as they came
        ├── assessments/
        │   ├── forests.json
        │   ├── wildfire.json
        │   └── ... (up to 8)
        ├── goals.json
        ├── actions.json
        ├── contacts.json
        ├── references.json
        ├── reviews.json               # annual reviews
        ├── notes.json                 # field notes (photos join via `note:<id>`)
        ├── photo-points.json
        ├── photos/
        │   └── <date> <name> <id4>.jpg + same-name .json (metadata sidecar; docs/photos.md)
        └── attachments/
            └── <date> <title> <id4>.<ext> + same-name .json (metadata sidecar, PDF text for search;
                 copied in when added — docs/margin-objects.md)
```

Design principles for this layout:

- **Human-readable.** A user should be able to open Finder, look at their plan folder, and recognize what is what.
- **Small files.** One property per folder; different data types in different files. Reduces sync conflicts.
- **Photos and attachments are just files.** Not embedded in JSON. Metadata lives in a sidecar `.json` next to the binary.
- **Portable.** The folder is the plan. Copying it copies everything.

Which file and field holds each part of the paper plan template is mapped in `docs/plan-template-mapping.md`.

Nouns in the data model: `Property`, `Vision`, `Values`, `Zone`, `Assessment`, `Goal`, `Action`, `Photo`, `MonitoringNote`, `AnnualReview`, `Contact`, `Attachment`, `Reference`. All are typed with Zod schemas in `src/lib/schema/`.

## Storage layer

All persistence goes through a single `StorageAdapter` interface in `src/lib/storage/`. The MVP implementation is `FolderAdapter`, which reads and writes files in the user's chosen plan folder via Tauri's file APIs.

**Never call Tauri file APIs directly from feature code.** Always go through the adapter. This keeps the app testable and keeps the door open for future adapters (in-memory for tests, browser IndexedDB for a possible future web build, etc.).

Every write is atomic: write to a temp file, then rename. This protects against corruption if the app crashes mid-write.

## Conventions

- **TypeScript strict mode.** No `any` without a `// @ts-expect-error` comment explaining why.
- **File naming:** `PascalCase` for React components, `camelCase` for everything else. One component per file.
- **Feature folders own their code.** If code is used only in one feature, it lives in that feature's folder. Promote to `src/lib/` or `src/components/` only when a second feature needs it.
- **Zod for all persisted data.** Every file read from disk is validated. Every file written is typed. Migrations are explicit and versioned (`docs/migrations.md`). Adding a field with an empty default (`""`, `null`, `[]`) is *not* a migration — old files load with it blank and keep their `schemaVersion`. A migration is required when existing data is renamed, removed, retyped, or changes meaning.
- **Errors are values.** Storage operations return `Result`-shaped objects, not thrown exceptions. UI decides how to surface them.
- **No console.log in committed code.** Use the logger in `src/lib/log.ts`.

## UI conventions

- **Tailwind for layout and spacing.** No custom CSS files except `src/styles/globals.css`.
- **shadcn/ui components first.** Only build a custom component when shadcn/ui does not have one.
- **The design is calm and unhurried.** See `docs/design-notes.md` for palette, typography, and voice. Do not introduce a new accent color, font, or radius without updating that file.
- **Every interactive element is keyboard-accessible.** Every form has proper labels. Every image has alt text.
- **Copy is plain and specific.** "Save plan," not "Submit." "No goals yet — add one to get started," not "Empty state."

## Rust conventions

- Only add Rust code when TypeScript genuinely cannot do the job.
- Commands exposed to the frontend live in `src-tauri/src/commands/` and are registered in `lib.rs`.
- Every command has a corresponding TypeScript wrapper in `src/lib/tauri/` so feature code never calls `invoke()` directly.
- Errors from Rust cross the bridge as strings; the TypeScript wrapper turns them into typed error values.

## Testing

- **Unit tests:** Vitest, alongside the code under test as `foo.test.ts`.
- **The storage layer has an in-memory adapter for tests.** Feature code is tested against it, not the real filesystem.
- **UI smoke tests:** Playwright, in `e2e/`. Kept small — the goal is confidence that the app boots, the main flows work, and nothing catastrophic broke. They run against `npm run dev` in plain Chromium (Tauri's macOS webview can't be automated), where `src/lib/tauri/browserShim.ts` stands in for the Tauri runtime with a `localStorage`-backed fake filesystem. A new Tauri command needs a matching case in the shim. The same setup lets you preview the UI in any browser at `http://localhost:1420`; add `?sample` to load a filled-in, made-up plan (`docs/sample-plan.md`). New guidelines and plan sections get sample content when they're built, and a check of the help topics that describe them (`docs/help.md`).
- **Do not chase 100% coverage.** Test the tricky logic (storage, migrations, schema validation, date math) thoroughly; leave presentational components mostly untested.

## Building and running

Prerequisites: Node 22.12+ (CI uses 24), Rust (stable), platform build tools per Tauri's docs.

```bash
npm install
npm run app:dev          # develop the desktop app (its own app id and plan folder — never the real one)
npm run dev              # develop in a browser at http://localhost:1420 (add ?sample for the sample plan)
npm run release          # checks, version, back up the real plan folder, tag and push; GitHub builds (docs/releasing.md)
npm run test             # unit tests
npm run test:e2e         # smoke tests
npm run lint             # eslint
npm run typecheck        # tsc --noEmit
npm run audit            # known advisories in shipped npm packages and Rust crates (docs/releasing.md)
```

## Things not to do

- Do not read or write the real plan folder (the one the installed app, `org.groundwork.desktop`, remembers), and do not run development builds as `org.groundwork.desktop`. Development builds use the development plan folder. Where both are on this computer is in the untracked `CLAUDE.local.md`; the installed app holds real data — see `docs/releasing.md`.
- Do not add a backend service, an authentication system, or a database server. Groundwork is local-first by design.
- Do not add a dependency without asking whether the app really needs it. Every dependency is a future maintenance burden.
- Do not introduce animation libraries, decorative motion, or gradients-for-vibes. See `docs/design-notes.md`.
- Do not build features that are not on `ROADMAP.md` without updating the roadmap first.
- Do not embed user photos in JSON as base64. They are files on disk.
- Do not write to the user's plan folder without going through the storage adapter.
- Do not silently migrate data. Migrations are explicit, versioned, and shown to the user.

## When you are unsure

Prefer the option that:

1. Matches the paper plan's structure.
2. Keeps the user's data readable without the app.
3. Uses fewer, more boring dependencies.
4. Ships sooner rather than later.

Ask before making architectural changes that touch the storage layer, the data schema, or the Rust side.
