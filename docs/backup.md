# Backup and restore

*Restoring now adds to a list of plans, and these controls are on the Settings page: see
`docs/plans.md` and `docs/settings.md`, which replace the confirmation and page described here
where they differ.*

**Status:** designed 2026-11-10; decisions settled the same day, all as proposed. **Built**
2026-11-10. As built: a zip entry with an absolute path is refused by checking its raw name, because
the `zip` crate's `enclosed_name` drops a leading root instead of refusing it, despite its docs.
Entries are dated when the backup is made, not with each file's own date. *Not now* on the
confirmation leaves the unpacked folder in place and says where it is. The over-4 GB test is
`#[ignore]`d for speed: `cargo test -- --ignored`, about 9 GB free.

ROADMAP.md, v1.0 *Cross-cutting*: "Export entire plan folder as `.zip` backup" and "Import from
`.zip`."

The plan folder is already portable, and anyone comfortable in Finder can copy it. This is for
everyone else: one button that makes a single file to keep somewhere safe, and one that brings it
back, including on a new computer.

## Where it stands

- The only backup today is the step in `scripts/release.mjs`, which uses macOS's `ditto` on the
  maintainer's Mac. Other users have nothing.
- Those backups hold the folder inside a parent folder (`--keepParent`), as Finder's *Compress*
  does. Restore should accept them.
- There is no way to change plan folder after onboarding, though `usePlanStore`'s reset already
  anticipates it, and `RequirePlanFolder` reopens the plan when `planFolderPath` changes.
- `FolderAdapter` holds whole files in memory, one at a time. That's fine for a photo, not for
  an archive of all of them.

## What it does

**Back up.** A *Save a backup…* button opens the system save dialog, suggesting
`Groundwork backup 2026-11-10 Oak Hollow.zip`. The zip holds one folder, with the plan folder's
contents inside it, so unzipping it by hand gives a readable plan folder without the app.

- A `Read me - Groundwork backup.txt` sits at the top of the zip, in plain language: what this is,
  how to restore it, what's safe to open, and how to get a copy to read. Restore leaves it out, and
  a later backup replaces it. It has a name of its own so a person's own `Read me.txt` is never
  mistaken for it.
- Everything in the plan folder goes in except `.DS_Store`, `Thumbs.db` and leftover `.tmp-*`
  files. Files Groundwork doesn't recognize are kept: the folder is the plan.
- Photos, PDFs and other already-compressed files are stored as they are. JSON is compressed.
- It is written to a temp file beside the destination, **read back and checked** (every entry's
  checksum), and only then renamed into place. A backup that can't be opened is worse than none.
- **Files still in the cloud.** A plan folder on iCloud Drive can hold `.name.jpg.icloud`
  placeholders for files not downloaded. If there are any, the backup stops and says which folder
  to download first, rather than quietly leaving photos out.
- Editing waits while it runs: the page shows "Saving your backup…" with the button disabled.

**Restore.** *Restore from a backup…* picks a `.zip`, then asks where to put it.

1. **Find the plan in the zip:** `groundwork.json` at the top, or inside a single top folder.
   Anything else: "This zip doesn't contain a Groundwork plan." `__MACOSX/` is skipped.
2. **Unpack into a new folder**, named after the zip, inside the chosen location (adding " 2" if
   the name is taken). Never into an existing folder, and never inside the open plan folder.
   Entries that are symlinks or whose paths leave the folder are refused.
3. **Check it opens** with the same reads `openPlan` makes, before anything switches. If it
   doesn't, the app stays on the current plan, says which file failed, and leaves the unpacked
   folder for the user to look at. A backup from a newer Groundwork fails here too.
4. **Say what's about to happen and confirm:** "Oak Hollow, 214 files. Groundwork will open this
   plan from *<new folder>*. Your current plan stays where it is, in *<old folder>*."
5. **Switch** to the new folder and open Overview.

No merging, ever. Restore never changes or deletes an existing folder.

**A copy to read.** The backup is JSON because it has to restore exactly, which makes it no use
for reading. *Save a readable copy…* opens the print view with the whole plan and its filled-in
worksheets, where the print dialog's *Save as PDF* makes the file. It can't be generated into the
zip: PDFs come from the system dialog, and there's no PDF library (`docs/printing.md`).

**On the Welcome screen,** below *Choose your plan folder*, a quiet *Restore from a backup* link
runs the same steps. This is the new-computer case.

## What it looks like

```
Back up and restore

Your plan is the folder at
~/Documents/Groundwork plan                 [Show in Finder]

Back up
Saves your whole plan, with its photos and files, as one zip file
for restoring into Groundwork. It isn't made for reading. Keep it
somewhere other than this computer.
[ Save a backup… ]

A copy to read or share
Makes a PDF of your plan that anyone can open. You can choose what
goes in it on the next page.
[ Save a readable copy… ]

Restore
Opens a plan from a backup, in a new folder. Your current plan
isn't changed.
[ Restore from a backup… ]
```

## Decisions (settled 2026-11-10, all as proposed)

1. **Where the zip work runs.** *Proposed:* **Rust, with the `zip` crate:** two small generic
   commands, `zip_folder(source, dest)` and `unzip_to_folder(zip, dest)`, with no plan logic in
   them. They stream from disk, so size doesn't matter, and they keep the window responsive.
   *Alternative:* **TypeScript with `fflate`**, tested fully against `InMemoryAdapter`, but
   `fflate` writes only 32-bit sizes (checked in 0.8.3's source), so a plan over 4 GB can't be
   backed up, and the whole zip passes through the web view. Repeat photos, PDFs and years of
   monitoring can plausibly reach that, which is why this meets CLAUDE.md's "TypeScript genuinely
   cannot do the job." `flate2` and `crc32fast` are already in `Cargo.lock`.
2. **Where a restore goes.** *Proposed:* always a new folder; the current plan is left alone.
   *Alternative:* replace the current plan folder's contents, after automatically backing it up.
   Tidier on disk, but it's the one design where a bug can destroy real data.
3. **Where the buttons live.** *Proposed:* a *Back up and restore* page under *Records* in the
   sidebar, plus the Welcome link. A later Settings page can link to it. *Alternative:* build a
   minimal Settings page now and put them there.
4. **Release.** *Proposed:* both together as v0.9.0: a backup isn't proven until it can be
   restored. Nothing saved changes, so no migration. *Alternative:* backup first, restore after.

## How it's built

**Rust** (`src-tauri/src/commands/`), each with a wrapper in `src/lib/tauri/zipFolder.ts`:

- Run off the main thread (`#[tauri::command(async)]`). Errors cross as strings, and the wrapper
  turns them into typed values.
- Rust commands aren't bound by the `fs` scope, so each checks its paths against
  `app.fs_scope().is_allowed`. The source must be the granted plan folder; the zip and the
  destination must have come from a dialog, which adds them to the scope. Confirm how this treats
  a save path that doesn't exist yet.
- Unpack entry by entry using `enclosed_name`, rather than the crate's `extract`, which recreates
  symlinks.
- `zip` with default features off, deflate only. Zip64 on.

**TypeScript:** `dialog:allow-save` added to the capability; `src/features/backup/` holds the page
and the steps above; `switchPlanFolder` in the settings store. The opening check needs the reads
in `openPlan` pulled out into a function that doesn't touch store state.

**Storage rule.** Backup only reads. Restore writes only to a folder it has just created, which
isn't a plan folder until the check passes; after that everything goes through `FolderAdapter`.

**Known limit.** `set_plan_folder_scope` forbids the previous folder, and Tauri's forbids always
beat allows (`Scope::is_allowed`). Going back to the old folder in the same session would fail
until the app restarts. Restore never does this, but a Settings page that changes folders must
fix it first. Removed in v0.10.0 (`docs/plans.md`): nothing is forbidden any more.

**Browser stand-in:** `zip_folder` and `unzip_to_folder` get cases in `browserShim.ts` that pack
the fake filesystem's files into one fake file, plus `plugin:dialog|save` and a file-picking case
for `plugin:dialog|open`.

## Testing

- **Rust unit tests** (`cargo test`, in the user's terminal): round trip; large stored files;
  hostile zips (`../` paths, absolute paths, symlinks); parent-folder and `__MACOSX` layouts;
  `.icloud` placeholders; a corrupt zip.
- **Vitest:** finding the plan in a listing, name suggestions, the opening check against
  `InMemoryAdapter`, including a plan that fails it.
- **Smoke:** back up and restore through the stand-in, and restore from Welcome.
- **By hand in the dev app,** against the dev folder only: back up, unzip it in Finder and compare,
  restore it, restore a release-style zip, and a plan over 4 GB made of filler photos.
- `docs/windows-and-linux.md`, Phase 3 item 7: add a backup restored across systems.

## Not in this plan

- Scheduled or automatic backups, and "last backed up" reminders.
- Restoring one property or section out of a backup.
- Encrypted zips.
- Other readable formats. The single web page (ROADMAP, v1.2) is the likeliest next one; Word,
  plain text and Markdown were considered on 2026-11-10 and left until someone asks.
