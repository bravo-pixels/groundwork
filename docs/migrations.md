# Migrations

**Status:** proposed 2026-12-04; all five decisions settled as proposed the same day. **Built**
2026-12-04, for v1.2. As built, differing from the proposal below:

- A migration names its file with `path(propertyId)` rather than a pattern, and carries the
  file's current `schema`: its output is checked against it before it's written.
- No `readMigratable` helper: `src/lib/storage/migrate.ts` (`findPendingMigrations`,
  `applyMigrations`) reads candidate files with `readJson(path, z.unknown())`, so the adapter is
  unchanged, and `openPlan` checks every property in the plan, not only the open one.
- The screens never get the writable adapter: `RequirePlanFolder` passes an `updatePlan`
  action in the outlet context, and the note (`src/features/plans/PlanNeedsUpdate.tsx`) calls it.
- A goal with `categories: []` still counts (old versions saved one on every goal), so every plan
  with goals sees the note once; when no goal had a category it says nothing written is removed.
- Updating clears save errors from while the plan was read-only. An edit typed but not saved
  before updating is dropped when the plan reopens; it couldn't have been saved anyway.
- Help: no new topic (the ten-topic ceiling, `docs/help.md`). Topic 10 became *A plan you can
  read but not change*, covering both reasons.
- The smoke test passed on the maintainer's machine the same day (all 59), and the same steps
  were walked by hand in the browser.

ROADMAP.md, *Releasing*: "Migration system (from v1.2) before the first change that renames,
removes or retypes saved data." The first such change is dropping goal categories from
`goals.json` (`docs/goals.md`, decided 2026-12-04). This file designs the system around that one
migration, and keeps it no bigger than that needs.

The rules it has to meet are already written down:

- CLAUDE.md: migrations are "explicit, versioned, and shown to the user"; "do not silently
  migrate data".
- `docs/audit.md`, Phase 2.4: "tested with a real old file; nothing silently rewrites data on
  load".
- `docs/releasing.md`, *Data safety*: every released sample plan in `e2e/fixtures/released/`
  must still open.

## Where it stands

- Every file has `schemaVersion: z.literal(1)`, and every read goes through Zod
  (`parseAndValidateJson`). A file that fails is an error and the plan doesn't open.
- **Zod drops keys it doesn't know.** If `categories` came out of `GoalSchema` with nothing else
  done, old goals would load without it, and the next save would erase it. That is exactly the
  silent migration the rules forbid, so the schema change and the migration have to ship together.
- `groundwork.json` records the newest Groundwork that opened the plan (`appVersion`). An older
  Groundwork that finds a newer one opens the plan **read-only** (A-04), so it can't write old
  fields back.
- The plan already has a read-only mode with a banner (`newerVersion` in the plan store).
- Backup is *Save a backup…* in Settings, through the system save dialog (`docs/backup.md`).

## What it does

### For the person using the app

When a plan opens and some of its files are in an older shape, the plan opens **read-only** with
a banner, the way it does when a newer Groundwork opened it last:

> **This plan needs a small update.** Groundwork 1.2 stores a few things differently. Until you
> update it, you can look but not change anything.
> - Goals: the quality of life / natural resources / production categories are no longer used.
>   They'll be removed from 3 goals: "An open, healthy oak woodland that can take a wildfire
>   without losing its big trees" (natural resources), …
>
> [Save a backup first…] [Update the plan]

- Each change says, in plain words, what happens to **their** data, naming the items it touches —
  so they can copy anything down before it goes.
- *Save a backup first…* is the existing backup button.
- *Update the plan* rewrites the affected files (atomic writes, as always), then reopens the plan
  normally. If a write fails, the error shows and the plan stays read-only; files already
  rewritten are fine as they are, since each migration can run on a file that's already done.
- A plan that's read-only because a newer Groundwork opened it is never migrated.

### In the code

- `src/lib/schema/migrations/` — one file per migration, plus a list of them in order. Each one
  is plain data and two functions:

  ```ts
  interface Migration {
    id: string;                      // "2026-12-goal-categories"
    file: (path: string) => boolean; // which files it looks at: properties/*/goals.json
    needed: (json: unknown) => boolean;
    describe: (json: unknown) => string[];   // the plain-words lines in the banner
    apply: (json: unknown) => unknown;       // pure; old JSON in, new JSON out
  }
  ```

- They run on the **raw JSON, before Zod**, so the current schemas only ever describe the
  current shape. Opening a plan reads each file once as text, checks every migration against
  it, and only then validates. (The adapter's `readJson` stays as it is; the plan store reads
  through a small `readMigratable` helper in `src/lib/storage/` that does text → migrations check
  → validate.)
- Pending changes go in the plan store (`pendingMigrations`), which puts the plan in read-only
  mode and drives the banner. `applyMigrations(adapter)` writes them and reopens the plan.
- No new Rust, no new Tauri command, no new dependency.

### This first migration

`2026-12-goal-categories`: any goal in `goals.json` with a `categories` key. `apply` deletes the
key from every goal; nothing else in the file changes. `GoalSchema` loses `categories`, and
`GOAL_CATEGORIES` goes with it.

## Testing

- Each migration has unit tests: `needed` is true for the old shape and false for the new;
  `apply` gives the new shape and leaves everything else alone; running it twice is the same as
  once.
- `releasedPlans.test.ts` (opens every released sample plan) changes to: every released plan
  either opens as it is or opens with the expected pending migrations, and after applying them
  opens cleanly with **no** pending ones. Every released copy has goal categories, so this tests
  the real old files.
- A plan-store test: opening a plan with pending migrations is read-only and saves are refused;
  after `applyMigrations` it is editable and the file on disk has no `categories`.
- The sample plan (`e2e/fixtures/sample-plan`) is updated to the new shape, so `?sample` opens
  without the banner. One smoke test opens a released copy and clicks *Update the plan*.

## Decisions

1. **Keep `schemaVersion: 1` for this migration** (proposed). Each migration knows its old shape
   by looking at it (here: is there a `categories` key?), so the number doesn't need to change.
   Bumping `goals.json` to 2 would make every Groundwork up to 1.1.2 refuse to open the plan with
   a schema error, instead of the friendlier read-only notice it already shows. A future
   migration that changes what a field *means* (where the shape alone can't tell) bumps the
   number; this one doesn't need to.
2. **Read-only with a banner until the person updates** (proposed), rather than a full-page
   screen that blocks the plan. It reuses the existing read-only mode, and they can still look
   at and print the plan as it was.
3. **Offer a backup, don't force one** (proposed). Releases back up the plan folder anyway, and a
   forced save dialog in the way of every update is more friction than this needs.
4. **No record of applied migrations** (proposed). Since each migration can tell from the file
   whether it's needed, a list in `groundwork.json` would only be a second thing to keep right.
   Add one if a later migration can't tell from the shape.
5. **Ships in v1.2**, as the roadmap has it.

## Migrations so far

| Id | File | What it does | Why |
|---|---|---|---|
| `2026-12-goal-categories` | `goals.json` | Takes `categories` off every goal | Goal categories dropped (`docs/goals.md`) |
| `2026-12-action-priority` | `actions.json` | Takes `priority` off every action; former other projects move to the end, in order | One list of actions (`docs/goals.md`) |
| `2026-12-actual-start` | `actions.json` | Takes `startDate` off each action's `completion`; one that differed becomes the action's `startDate` | A shorter record on each action (`docs/goals.md`) |

| `2026-12-action-photo-points` | `actions.json`, `photo-points.json`, `photos/*.json` | Takes `role` off every photo; an action's before and after become a photo point of its own | Simpler photos (`docs/photos.md`). |

When several migrations change one file, they run in order on it and the file is written once
(`applyMigrations`): an in-between write would be checked against the current schema, which
drops keys a later migration still reads.

## Migrations over several files

Added 2026-12-05 for `2026-12-action-photo-points`, which changes three kinds of file together.
Decided the same day: a migration names fixed files and folders, rather than getting the whole
property folder.

- A `PropertyMigration` (`kind: "property"`, `src/lib/schema/migrations/migration.ts`) names
  `paths` and `folders` for a property. It gets the raw JSON of all of them at once, as a map
  from path to JSON. A missing file or folder is left out. So is a folder's file that isn't valid
  JSON: the plan already shows it as unreadable, and it shouldn't block the update.
- `apply` returns the files to write, **in order**, each with its schema. They are written one at
  a time, each atomic, stopping at the first failure. The order is the migration's to choose, so
  that a run stopped part-way can run again and finish the same way.
- Its pending entry's `path` is the property's folder (`properties/<id>`).
- `applyMigrations` runs every single-file migration first, then the ones over several files in
  list order, each reading its files again, so it sees what the single-file ones wrote.
- Opening a plan reads those files once more to check them. For photos that is one extra small
  read per sidecar.
