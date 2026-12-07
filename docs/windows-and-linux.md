# Windows and Linux

**Status:** planned 2026-11-10. The order of work is now in `docs/going-public.md`. Phases 1 and 2
are written (2026-12-03). Nothing here has been built or run on Windows or
Linux yet; what's said about those systems comes from reading the code and Tauri's docs, and
Phase 3 is where it gets checked.

Groundwork is free and open source and is meant to reach anyone who can use it (`VISION.md`), and
many landowners don't use a Mac. The goal is public, installable builds for Windows and Linux,
with the same plan folder working on all three systems.

## Where it stands

Already portable:

- **Paths.** `FolderAdapter` builds absolute paths with Tauri's `join`, so each system gets its
  own separator. Paths inside a plan are always `/`-separated.
- **File names.** Photo and attachment names are reduced to letters, numbers, spaces and hyphens
  (`src/lib/schema/photo.ts`, `attachment.ts`), so none of Windows's forbidden characters get in.
- **Rust.** One small command and the official fs, dialog and opener plugins.
- **Shortcuts.** Print is `CmdOrCtrl+P`; Back accepts Ctrl as well as ⌘.
- **Bundling.** `targets: "all"` and `icon.ico` are already set.
- **The content security policy** covers the Windows origin (`http://tauri.localhost`) through
  `'self'`, and `tauri:` covers macOS and Linux. Expect to confirm this in Phase 3.

Mac-only today:

- The title bar (`titleBarStyle: "Overlay"`, `TitleBar.tsx`).
- The app menu (`appMenu.ts`).
- Wording: "Show in Finder", "open in Finder", ⌘ hints.
- `scripts/release.mjs` (`/Applications`, `~/Library`). Since 2026-12-06 it no longer builds;
  it's the maintainer's tool for the checks, version, backups and tag (`releasing.md`).
- `docs/printing.md` assumes macOS's *Save as PDF*.

## Before any of this: going public

Public builds need a public repo, and a public repo has its own conditions.

1. **Permission for the program materials.** `program-resources/` holds text transcribed from OSU
   Extension publications. The repo's MIT license covers Groundwork's code, not that content.
   **Nothing goes public until OSU's answer is in writing.** With permission, record its terms in
   `NOTICE.md` and add the credit and "not an official OSU product" statement to
   the app, in the wording OSU asks for (done 2026-12-06: `NOTICE.md`, README, Settings › About). Without it, the app links to the publications instead,
   and the worksheets need rethinking.
2. **Decide what history goes public** (Decision 1). Every commit carries the author's email.
3. **Scan the history for secrets.** None are expected: signing secrets live in the keychain.
4. ~~**Generalize the docs.**~~ Done for v1.0: home folders moved to the untracked
   `CLAUDE.local.md`.
5. ~~**Fix the README.**~~ Done for v1.0. The README and CONTRIBUTING already point at the public
   repo's address (`github.com/bravo-pixels/groundwork`) and the contact address
   (`support@bravopixels.com`).

## Decisions

| # | Decision | Decided | Why |
|---|---|---|---|
| 1 | Public repo history | A fresh repo with one first commit, at `github.com/bravo-pixels/groundwork` (the bravo-pixels organization, owned by the private repo's owner) | Keeps the email and old personal paths out without rewriting history. Private history stays in the private repo. Transferring the private repo itself would publish every commit's author email |
| 2 | Title bar on Windows and Linux | The system's own title bar; hide `TitleBar` there | Drawing our own window controls means maintaining them on every desktop |
| 3 | Menu on Windows and Linux | No menu bar; Ctrl+P and the existing Print page | `setAsAppMenu()` would add a File/Edit/Window bar inside the window for one command |
| 4 | Windows installer | NSIS (`.exe`) only, x64 only | Installs per user without an admin password. Add MSI or ARM builds if someone asks |
| 5 | Linux formats | AppImage and `.deb` | Both come from Tauri directly. Flatpak needs its own manifest and review; revisit on demand |
| 6 | Windows signing | SignPath Foundation; Azure Artifact Signing as the fallback | See *Signing* |
| 7 | Mac downloads | Publish a notarized DMG in the same release | Otherwise a public release leaves out the system the app was built on. `docs/signing.md`, *Later*, covers the DMG |

## Phase 1: Builds in CI

No Windows or Linux computer is needed to build. A GitHub Actions workflow with `tauri-action`
runs on `windows-latest` and `ubuntu-22.04` when a `v*` tag is pushed, and attaches the installers
to a **draft** GitHub Release for the maintainer to check and publish.

- `npm run release` stays as it is for the maintainer's own install. *(Changed 2026-12-06: it
  no longer builds or installs; the installed app updates from GitHub — `releasing.md`.)* It already tags and pushes, so
  the workflow picks up from there, and the release script's checks still come first.
- Ubuntu 22.04 rather than the latest, so the Linux builds run on older distributions. It needs
  `libwebkit2gtk-4.1-dev`, `librsvg2-dev`, `patchelf` and the rest of Tauri's Linux prerequisites.
- `bundle.webviewInstallMode` set so the Windows installer fetches WebView2 on the rare machine
  without it.
- Typecheck, lint and unit tests run on all three systems on every push. They're the cheap way
  to catch path and case-sensitivity bugs. Standard runners are free on public repos.

## Phase 2: Code changes

1. **`src/lib/platform.ts`:** one small helper reading `navigator.userAgent` (Mac, Windows or
   Linux). No new dependency; `@tauri-apps/plugin-os` isn't worth adding for this. It also works
   in the browser stand-in. *Built early, 2026-11-13, for the Help page (`docs/help.md`):*
   `platform()`, `fileManagerName()` and `shortcut()`, unit-tested.
2. **Title bar.** Render `TitleBar` on macOS only, and remove the top space the layout keeps for
   the bar. (The theme control has moved to Settings.) `titleBarStyle` and `hiddenTitle`
   are ignored outside macOS, so the Tauri config doesn't change.
3. **Menu.** `installAppMenu` runs on macOS only. Elsewhere, Ctrl+P and Ctrl+, key handlers do the
   same, and F1 opens Help, as ⌘? does from the Help menu on macOS (`docs/help.md`, Decision 5).
4. **Wording.** A `fileManagerName()` helper: Finder, File Explorer, or "your file manager". Show
   "Ctrl" instead of ⌘ outside macOS. Places: `AttachmentDialog.tsx`, `Onboarding.tsx`, and every
   *Show in Finder* button (`PlansSection.tsx`, `BackupSection.tsx`, `AttachmentDialog.tsx`). The
   helpers exist (item 1) and the Help topics already use them, so Help on Windows will say
   *Show in File Explorer* — these buttons must change to match. Also the print page's own line,
   "PDF → Save as PDF" (`PrintView.tsx`), which Help already words per system.
5. **Opening attachments.** Check `opener:allow-open-path`'s `**/attachments/*` against Windows
   paths with backslashes. `AttachmentDialog` also builds its full path with a literal `/`; move
   it to Tauri's `join`.
6. **Docs.** `docs/printing.md` gains each system's way of saving a PDF. Check the names the Help
   page uses (*Microsoft Print to PDF*; *Print to File*, as PDF) in Phase 3.

## Phase 3: Testing on real systems

Windows in a virtual machine on the Mac (Parallels or UTM, Windows 11 for ARM, which runs x64
builds through emulation), or a rented cloud machine for an afternoon. Linux in an Ubuntu GNOME
virtual machine. Test the riskiest item first:

1. **Printing on Linux.** WebKitGTK printing is the least certain part of this plan. If it can't
   produce a usable PDF, Linux needs a different answer before anything else is worth doing.
2. **The *First install* checks** in `docs/releasing.md` on each system: choose a folder, fill in
   sections, add a PNG and a PDF map, answer a worksheet, quit and reopen, look at the files.
3. **PDF maps and images on WebKitGTK**, where rendering varies by distribution.
4. **The content security policy** in each real web view.
5. **Saving in synced folders:** OneDrive, Dropbox and a network share. On Windows the
   temp-then-rename save can fail when antivirus or a sync client has the file open. If it does,
   `FolderAdapter` needs a short retry and a clear error.
6. **Long paths on Windows.** Photo names under a deep OneDrive folder can approach the 260
   character limit.
7. **A plan folder moved between systems,** Mac to Windows and back, both as a folder and as a
   backup zip (`docs/backup.md`). It should open unchanged.

## Phase 4: First public release

Publish unsigned Windows and Linux builds to a small group of testers, with install notes in the
README. Windows shows SmartScreen's "More info → Run anyway", and Smart App Control can block
unsigned apps with no override, so this isn't the general release. Linux needs no signing. An
actual release also gives SignPath something to review.

## Phase 5: Windows signing

**SignPath Foundation** signs open-source projects for free. It asks for an OSI-approved license
with no dual licensing (MIT qualifies), a public repo, builds in CI, multi-factor login, and a
code-signing policy page with its attribution line. Windows shows the publisher as "SignPath
Foundation", and the project never holds a key. Check the current terms when applying.

**Fallback: Azure Artifact Signing,** roughly $9.99 a month. Individuals must be in the US or
Canada and pass an ID check; Windows then shows the signer's legal name. It connects through
Tauri's `bundle.windows.signCommand`. Billing starts when the account is created.

Either way, a new publisher may still see SmartScreen warnings until enough people have downloaded
it. Add a section to `docs/signing.md` when this is built.

## Phase 6: Auto-updater

ROADMAP v1.1. With a public repo, the updater reads `latest.json` from GitHub Releases, with no
token in the app. It needs its own Tauri update key, separate from Apple's and Windows's signing,
kept as a GitHub secret. Back up the plan folder before an update, as `npm run release` does on
the maintainer's Mac; the updater won't do that by itself.

## Not in this plan

- Mobile builds (ROADMAP, v2).
- Linux packages beyond AppImage and `.deb`.
- The Microsoft Store, Flathub or Snap Store.
