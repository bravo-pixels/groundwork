# The problem log

**Status:** proposed 2026-12-07; all eight decisions settled the same day, as proposed. **Built** 2026-12-07 as
*How it's built* describes; checked by the maintainer in the macOS dev app the same day ("Works").

A short plain-text file on the landowner's own computer that records what went wrong and when, so
a problem report can say more than "it didn't save". Nothing is sent anywhere: the landowner
reads it, and chooses whether to attach it to a report.

## Why now

- **Windows and Linux are public.** Problems there come from computers the maintainer can't
  watch: folder permissions, synced folders, antivirus holding a file, paths with backslashes.
  Those are the problems least likely to be described well from memory.
- **Today the app keeps nothing.** `src/lib/log.ts` writes only to the developer console, which
  no one sees in the installed app. Its own comment names a file as the next step.
- **The interesting failures aren't logged at all.** There are about fifteen `log.*` calls (clean-
  up after removals, links that won't open, the menu). A plan that won't load, a save that fails,
  a backup or restore that stops, an update that won't install: those travel as `Result` values to
  the screen and are forgotten once the message is closed.
- **The issue form asks for the message word for word.** People paraphrase, or the message is
  gone. A log gives the exact error, the version and the system.

## What it is

- **One plain-text file,** `groundwork.log`, in the app's own folder on that computer, never in
  the plan folder (so it doesn't sync, travel in backups, or show up in someone's binder).
- **One line per event:** local time, level, the message, and a short error code where there is
  one.

  ```
  2026-12-07 14:03:12 -08:00  ERROR  Couldn't save goals. — io-error in properties/0d1c…/goals.json (Permission denied (os error 13))
  ```

- **A header line each time the app opens:** version, system, and how it was installed (`app` on
  macOS, `nsis` for the Windows installer, `appimage`, `deb`). *As built:* the system's own
  version and the chip aren't readable without another plugin, so the issue form still asks for
  them.
- **Small and self-limiting.** When it passes its size limit at start-up, it becomes
  `groundwork.old.log` (replacing the previous one), and a new file starts.

## What it records

At `info` and above. `debug` never goes to the file.

| Records | Level | From |
| --- | --- | --- |
| The app opened (the header line) | info | start-up |
| A plan couldn't be opened, and why (code, which file) | error | plan store, `status: "error"` |
| A save failed (which section, code, which file) | error | plan store, `saves.<x>.status: "error"` |
| A migration was applied, or refused | info / error | `migrate.ts` |
| A backup or restore failed | error | backup feature |
| The update check or install failed | warn / error | `updates.ts` |
| Errors nobody caught (`window` `error` and `unhandledrejection`) | error | `main.tsx` |
| Today's `log.warn` / `log.error` calls | warn / error | unchanged |

It doesn't record pages visited, clicks, timings, what was typed, or anything from the plan's
content.

## What it never contains

This is the part that matters most. The rule: **record what kind of thing went wrong and where in
the app, never what the landowner wrote, and never where their files are.**

- **No plan content.** No names, notes, descriptions, captions, contacts, values or answers.
- **No folder locations.** The plan folder becomes `<plan folder>`. The home folder becomes `~`.
  Any other path (where a backup was saved, an attachment's original location) keeps only its
  extension: `<a .zip elsewhere>`.
- **File names inside the plan folder:** the fixed ones are kept (`goals.json`,
  `assessments/forests.json`); photos and attachments, whose names come from captions and titles,
  keep only their folder, short id and extension (`photos/…a1b2.jpg`).
- **Schema errors as codes, not messages.** Zod's messages can quote the value it rejected. The
  log keeps the issue's code and its place in the file (`actions.3.status: invalid_value`), not
  its message.
- **Links: the site only.** A link that won't open is logged as `https://extension.oregonstate.edu/…`,
  because a landowner's own links can point at private pages.

All of this happens in one function, `redact`, that every line passes through before it's written,
with unit tests for the shapes of macOS, Windows and Linux paths. A line it can't make safe is
written as its level and code only.

## Where the file lives

The system's own place for an app's logs, with Groundwork's app id:

- **macOS:** `~/Library/Logs/org.groundwork.desktop/` (also listed in the Console app)
- **Windows:** `%LOCALAPPDATA%\org.groundwork.desktop\logs\` (not copied between computers
  in a roaming profile)
- **Linux:** `~/.local/share/org.groundwork.desktop/logs/`

The dev app has its own app id, so its log never mixes with the installed app's. The browser
preview keeps the console only and writes no file.

## How the landowner sees it

- **Settings › About**, below the version:

  > **Problem log.** Groundwork keeps a short record of errors on this computer. It holds no
  > names, notes or folder locations, and it stays here unless you send it.
  > *Show in Finder* · *Copy the log*

  *Show in Finder* (*File Explorer*, *your file manager*) uses `fileManagerName()`, like the other
  buttons. *Copy the log* puts the whole file on the clipboard (`navigator.clipboard`, no new
  permission), ready to paste into a report.
- **The issue form** (`.github/ISSUE_TEMPLATE/problem.yml`) gets an optional field: "Problem log
  (Settings › About › Copy the log). Read it before you paste it."
- **`PRIVACY.md`** gains one paragraph under *Your plan stays where you put it*: the log, what's
  in it, where it is, that it's never sent.
- **`CONTRIBUTING.md`**, *Reporting bugs*: the same pointer as the issue form.
- No Help topic: Help is about the plan, and the About line explains itself.

## Decisions (settled 2026-12-07, all as proposed)

1. **How it's written.** *Proposed:* a file sink in TypeScript, added to `log.ts`'s existing
   `sink` seam, writing through a small wrapper in `src/lib/tauri/logFile.ts` (plugin-fs's
   `writeTextFile` with `append`, already a dependency and already permitted). Lines are queued
   and written one at a time, so two can't interleave. *Alternative:* `tauri-plugin-log`. It also
   catches the Rust side's own logs and handles rotation, but it's a new Rust crate and npm package,
   and the Rust side logs almost nothing worth having.
2. **Where.** *Proposed:* the system's log folder (above). It takes one line in `lib.rs`, next to
   the existing grant for the config folder, so the fs scope allows it. *Alternative:* the app's
   config folder, already allowed, no Rust change; on Windows that folder roams with the profile,
   and the file sits beside the settings rather than where people look for logs.
3. **What's recorded.** *Proposed:* the table above, at `info` and above. *Alternative:* errors
   only, no header or migrations. Smaller, but the header is what makes a report useful.
4. **What's kept out.** *Proposed:* the rules above, in one `redact` function. *Alternative:*
   keep full paths, which are easier to read when debugging, and rely on the landowner reading the
   log first. Not recommended: the plan folder's name is often the family's or the property's name.
5. **Size.** *Proposed:* 256 KB per file (about 1,500 lines), with one older file kept, so at most
   half a megabyte. Checked at start-up only. *Alternative:* a smaller single file (64 KB), less to
   read but it may lose the start of a long-running problem.
6. **An off switch.** *Proposed:* none. Nothing leaves the computer, and a switch would mostly be
   found off just when a log is needed. *Alternative:* a switch in Settings › About, on by default.
7. **Sharing it.** *Proposed:* *Show in Finder* and *Copy the log* in About, the optional issue
   field, and the `PRIVACY.md` and `CONTRIBUTING.md` lines. *Alternative:* *Show in Finder* only,
   leaving copying to the landowner.
8. **When it ships.** *Proposed:* as v1.4.0 (a minor release: a new feature), before step 5 of
   `docs/going-public.md`, so the first announced group has it from the start. A line goes on
   `ROADMAP.md` under *Windows and Linux*, before *First public release*. *Alternative:* after the
   first public release, as a v1.1 item.

## Considered and left out

- **Sending reports automatically** (Sentry and the like). Against the local-first design and
  `PRIVACY.md`'s "collects nothing", and a service to run.
- **A "Report a problem" button that opens a pre-filled GitHub issue.** Putting log lines in a URL
  is the wrong place for them, and most landowners don't have GitHub accounts. The support email
  in `PRIVACY.md` already covers them.
- **Detailed debug logging.** More to read, more to leak, more to maintain.
- **Rust panics.** If the Rust side panics, the app closes and nothing from it is in the log.
  Those have been rare to none; revisit if a report shows one.
- **A screen for render crashes.** There's no React error boundary today, so a crash while drawing
  a page leaves a blank window. The log will record it (the `window` `error` listener), but a
  friendly screen with *Reload* and *Show the log* is a separate change, worth its own small design.

## How it's built

- `src/lib/logLine.ts` + tests: `redact`, `safePlanPath`, `describeDetail` and `formatLine`.
  Paths on all three systems, plan folders, the home folder, network shares, photo and attachment
  names, links, Zod issues, and objects that might hold plan data (written only as "an object").
  Links are set aside before paths are looked for, so a link's path isn't read as a file's.
- `src/lib/tauri/logFile.ts`: the folder (`appLogDir`), start-up rotation, append, and reading
  both files for *Copy the log*. Nothing in it throws or logs. `HAS_LOG_FILE` is `isTauri()`, so
  the browser preview has no file and no About lines.
- `src/lib/log.ts`: `startLogFile(writer, header)` adds the file to the console sink. Lines
  logged before the file is ready are held (up to 200) and written after the header, made safe
  with the folders known by then. If a write fails, the file is dropped for the rest of the
  session and the console carries on. `setLogContext` takes the plan folders and the home folder.
  Tested with a fake writer.
- `src/lib/startLogging.ts`: the header line, the `window` `error` and `unhandledrejection`
  listeners, and starting the file. `main.tsx` calls them and keeps the plan folders in step
  with the settings store's list of plans.
- Log calls: the plan store's `setSave` (every failed save) and `openFailed` (every way a plan
  fails to open), applying migrations (info when done, error when not), saving one backup or all
  of them (without the plan's name, which is the property's), restoring, and the update check and
  install.
- `src-tauri/src/lib.rs`: the log folder joins the config folder in the fs scope.
- `src/features/settings/ProblemLog.tsx` in Settings › About.
- `PRIVACY.md`, `CONTRIBUTING.md`, the issue form, `docs/README.md`.

Checked in the macOS dev app 2026-12-07. Still to check by hand on Windows and Linux: the file appears in the expected folder, *Show in…*
opens it, *Copy the log* pastes, and a forced save error (a read-only plan folder) is recorded
without its path.
