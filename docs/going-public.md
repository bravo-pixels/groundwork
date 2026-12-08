# Going public

**Status:** decided 2026-12-03 (see *Decisions*). Steps 3 and 4 are written, but haven't run on
GitHub or been tried on Windows or Linux. On 2026-12-06 making the repo public moved ahead of
the rest of step 3 (*Make the repo public*, after step 2). Updater details: `updates.md`. This updates the order in
`windows-and-linux.md`, which still holds the details of the Windows and Linux work.

Goal: anyone can download Groundwork for Mac, Windows or Linux, and the app can update itself.

## What was checked on 2026-12-03

| Check | Result |
|---|---|
| Current files: name, email, home folders, common key formats | Clean. The contact address is `support@bravopixels.com`; an address with a first name was replaced on 2026-12-03 (README, CONTRIBUTING, `windows-and-linux.md`) |
| Image and PDF files | A text search found no names or locations. Not yet checked with a metadata tool |
| Git history | **Not clean.** All 129 commits and 41 tags carry a private email. Five commits mention home folders |
| The built Mac app | **Not clean.** The program contains 289 lines with the home folder's path, added by the Rust compiler |
| The Mac signature | Names the owner of the Apple certificate. This can't be hidden |
| GitHub Actions and updater | Neither exists yet |
| Credit to OSU in the app | Blank in `AboutSection.tsx`, waiting for OSU's wording. *Added 2026-12-06* |

## Steps, in order

Each step ends with a check by the maintainer.

### 1. Record OSU's permission

Done 2026-12-06: `NOTICE.md` at the repo root, the README's License section, and Settings › About.
The LICENSE names BravoPixels. All of OSU's text is in `program-resources/` (the description
prompts moved there from code the same day), which is the path `NOTICE.md` names.

- Put OSU's terms in `NOTICE.md`.
- Fill in the credit in `AboutSection.tsx`, and add it to the README.
- Say clearly that MIT covers the code, and what terms cover OSU's text.

### 2. Make a clean public repo

- Start `bravo-pixels/groundwork` from one new first commit. Copy only tracked files.
- Set the new repo's commit email to GitHub's private "noreply" address **before** that commit.
- Work in the new repo from then on. Keep the old one private, as an archive, and never push it
  to the new address.
- Keep the new repo private at first. Run a secret scan and a metadata scan, then make it public
  (now its own step, below).
- Turn on two-step login for the organization, branch protection, secret scanning and private
  security reports.

How, settled 2026-12-06:
- Commits are by **BravoPixels**, with the noreply address of the GitHub account that pushes. It
  is set in this repo's own git settings, not globally.
- Work stays in the same folder. Its old `.git` moves next to it as `Groundwork old history.git`,
  a local archive. The private `vibrantj/groundwork` stays as the other copy, in step with it at
  d0f48e0. A new `.git` starts here, so `node_modules`, `CLAUDE.local.md` and the dev setup stay.
- The first commit holds exactly the files the old repo tracked: the two lists are compared
  before committing.
- After pushing `main`: make it the default branch, delete `secrets-check`, and let CI run for
  the first time.
- Checked before the commit, 2026-12-06: no names, home folders, private emails, keys or tokens
  in the 2273 tracked files, and no metadata in the 500 images and PDFs, apart from one icon
  naming Adobe ImageReady.

**Done 2026-12-06,** except the last three items, which are the maintainer's, in GitHub's
settings:
- First commit ad2d883 ("Groundwork 1.3.0"), pushed to `bravo-pixels/groundwork`, still private.
  `main` is the default branch, `secrets-check` is deleted, and CI ran for the first time.
- `origin` in this folder is now `bravo-pixels/groundwork`.
- ~~Still to do: two-step login for the organization; secret scanning and private security reports;
  branch protection.~~ All done 2026-12-06, once the repo was public (*Make the repo public*).
- ~~Until step 3 changes it, don't run `npm run release`.~~ Changed 2026-12-06 (step 3): it no
  longer builds, so its tag is the only build. The first one is also `release.yml`'s first run.

### Make the repo public (between steps 2 and 3)

Moved ahead of the rest of step 3 on 2026-12-06, without renumbering the steps. Reasons:
- On a private repo, macOS build minutes cost about ten times as much, and `release.yml`'s first
  run may take a few tries.
- The updater can't read `latest.json` from a private repo, so the full tag → publish → update
  flow can only be tried once it's public.
- Branch protection and secret scanning need a public repo on GitHub's free plan.

A public repo isn't a public release: nothing is announced, and draft releases stay private.

Before, the maintainer's checks:
- The CI run for the new release script (3cb942e) passes. **Passed 2026-12-06** (run
  47721779286 for 7dd3375, which includes it; 5aa5d4b passed too).
- `SECURITY.md` and `PRIVACY.md` are reviewed. **Approved by the maintainer 2026-12-06.**
- The name "Groundwork" is checked against similar software. A rename after this is visible and
  breaks links. (The app id `org.groundwork.desktop` can wait until step 5.)
  **Checked 2026-12-06: keep "Groundwork".** No land or stewardship planning software uses it. The
  nearest: Groundwork USA (an environmental nonprofit, not software), an iOS field-operations app
  for utility and construction teams, and GROUNDWORK software trademarks for other uses (network
  monitoring, spreadsheets and workflow). The name stays paired with "Land Steward" wherever it's
  introduced: the repo description and the README's first sentence already do.

Then, in GitHub's settings (the maintainer; Claude can't change them):
- Settings › General › *Change visibility* to public.
- Right after: branch protection on `main`, secret scanning, private vulnerability reporting, and
  two-step login for the organization.

Once public, the code can be copied and cached for good, so this can't really be undone.

**Done 2026-12-06:** `bravo-pixels/groundwork` is public. Read back with `gh` the same day:
- Rulesets, both active with an empty bypass list. *Protect Main Branch* (default branch):
  restrict deletions, block force pushes. *Protect release tags* (`refs/tags/v*`): restrict
  deletions, restrict updates, block force pushes. Creating tags stays open, so
  `npm run release` works.
- Secret scanning, its *push protection* (a push holding a recognizable key or token is refused),
  and private vulnerability reporting: on.
- Two-step login required for every member of the `bravo-pixels` organization: on. SignPath asks
  for this too (step 6).
- The organization is on GitHub's free plan, which covers all of the above for a public repo.
- GitHub's language bar counted only a deleted tag's `.cjs` file until a push to `main` on
  2026-12-06 made it recount; it now shows about 96% TypeScript. The `.gitattributes` rules stay.

### 3. Build on all three systems

- `ci.yml`: typecheck, lint and tests on Mac, Windows and Linux for every push.
- `release.yml`: a version tag builds the installers and puts them in a **draft** release.
  - Mac: signed, notarized DMG, for Apple and Intel chips. *Universal in v1.3.1; one per chip from
    v1.3.2 (see "Mac downloads by chip").*
  - Windows: one `.exe` installer (x64).
  - Linux: AppImage and `.deb`.
- `scripts/check-build-paths.mjs` fails the build if a home folder is inside the app. GitHub's
  own build accounts name no one, so paths don't need rewriting.
- Both workflows run only in `bravo-pixels/groundwork`.
- Pin every third-party action to an exact commit.
- At the switch to the new repo, `scripts/release.mjs` stops building and installing. It keeps the
  checks, version bump and tag, backs up the plans, and saves a copy of the installed app for
  rolling back. The maintainer's app then updates like everyone else's. Done 2026-12-06 (3cb942e).
- First CI run on the new repo (47695895083, ad2d883): passed on all three systems, 2026-12-06.
- Apple secrets the Mac build needs, in a GitHub environment named `mac-signing` limited to `v*`
  tags: `APPLE_CERTIFICATE` (the exported .p12, as base64), `APPLE_CERTIFICATE_PASSWORD`,
  `APPLE_ID`, `APPLE_PASSWORD` (app-specific) and `APPLE_TEAM_ID`.
- Finish `windows-and-linux.md` Phase 2 (title bar, menu, wording), then Phase 3 (hand testing).

Once the repo is public (moved 2026-12-06; see *Make the repo public*):
- `release.yml`'s first run, from the first `npm run release`, ending in a draft release.
- Publish it, install its DMG by hand once, and check the next release arrives as an update.
- Phase 3 hand tests on Windows and Linux, and ~~`npm run audit` in CI~~ (done 2026-12-06). These can also wait until
  just before step 5.

How the release script changes, settled 2026-12-06:
- **Kept:** the repository checks (on `main`, clean, in step with `origin`); typecheck, lint, unit
  and smoke tests, clippy and `cargo test`; the version bump and sample-plan snapshot; the plan
  backups (same names, newest 20 releases).
- **Removed:** the keychain and certificate check, `tauri build`, the signature checks, quitting
  Groundwork and installing it. Signing now happens only in `release.yml`.
- **Changed:** the installed app is *copied*, not moved, to `Groundwork <version>.app` in the
  backups folder (only the latest kept). It stays installed and running.
- **Then:** commit, tag, push, as before. The push is what starts `release.yml`, so a failed push
  is now an error that says how to push by hand. The script ends with the Actions link and what's
  left: check the draft release, publish it, and update from Settings › Updates.
- Mac only, as before: it stops on other systems.
- **One hand install.** v1.3.0 was built on the maintainer's Mac, so it has no updater. The first
  release built on GitHub is installed from its DMG by hand, once (`releasing.md`).

### Mac downloads by chip (planned 2026-12-06)

**Status:** decided 2026-12-06, all three as proposed. **Built** the same day (`release.yml`,
`update-manifest.mjs`, README); first run with v1.3.2. Replaces the single universal DMG of v1.3.1 with one
download per kind of Mac, so each is about half the size and holds only the program its Mac runs.

What changes:
- **`release.yml`:** two Mac jobs instead of one, both in the `mac-signing` environment, each
  signed, notarized and checked as now: `--target aarch64-apple-darwin` (Apple silicon) and
  `--target x86_64-apple-darwin` (Intel).
- **File names.** Tauri calls the update file `Groundwork.app.tar.gz` for both, so the two would
  collide in the release. Each job renames its own to `Groundwork_<version>_<chip>.app.tar.gz`
  (and its `.sig`). The signature covers the file's contents, not its name, so renaming is safe.
- **`update-manifest.mjs`:** `darwin-aarch64` points at the Apple silicon file and `darwin-x86_64`
  at the Intel one. The draft step expects 8 files instead of 6.
- **Updates from v1.3.1.** The universal copy reports itself by the chip it's running on, so on
  an Apple silicon Mac it updates to the Apple silicon build, and on an Intel Mac to the Intel
  one. A copy of the wrong kind run through Rosetta stays that kind; only a fresh download fixes it.
- **Download help.** The README and the release notes say how to tell: Apple menu › *About This
  Mac* shows *Chip: Apple M…* or *Processor: Intel…*. An Intel Mac can't open the Apple silicon
  download at all; an Apple silicon Mac runs the Intel one slowly, through Rosetta.
- **Licenses.** `licenses.mjs` already follows the target, so each build lists its own crates.
- **Docs:** `releasing.md` (step 6), `updates.md`, the README's *Download* section, this file.

| # | Question | Proposed | Alternative |
|---|---|---|---|
| 1 | Keep the universal DMG too? | **No**: two downloads only. A third that works everywhere invites the "which one?" question it was meant to avoid | Keep it as a third download, labelled "if you're not sure" |
| 2 | Where the Intel build is made | **On the Apple silicon runner**, by cross-compiling, as the universal build already does. The Intel half of the universal build has worked this way since v1.3.1 | On GitHub's Intel runner (`macos-15-intel`), which could also run the tests on Intel; Intel runners are being retired |
| 3 | What the DMGs are called | **`Groundwork_1.3.2_Apple-silicon.dmg` and `Groundwork_1.3.2_Intel.dmg`**: the words people see in *About This Mac* | Tauri's own `…_aarch64.dmg` and `…_x64.dmg` |

**v1.3.2, 2026-12-06:** built and published as planned (8 files; the DMGs 5.6 and 5.9 MB, against
10.6 MB universal). **The first update through the app worked:** the maintainer's universal v1.3.1
found v1.3.2 in Settings › Updates and installed the Apple silicon build.

**Renamed from v1.3.3** (decided 2026-12-06): `…_Mac-Apple-silicon` and `…_Mac-Intel`, for both the
DMG and the update file. "Intel" alone doesn't say Mac, and most Windows PCs have Intel chips too.
Installed copies don't care: they follow whatever `latest.json` names.

### 4. Add updates, before the first public release

A version without the updater can't update itself, so it must be in the first one.

- Add Tauri's updater plugin (and its restart plugin). This changes the Rust side.
- Make an update key. The private half goes in GitHub secrets **and** an offline copy. If it is
  lost, installed apps can never update again.
- The app checks at startup, and from a button in Settings. It never installs without asking.
- Before installing, it offers to back up the plan using the existing backup code.
- Settings gets an off switch. Help explains that checking contacts GitHub.
- **Mac, Windows, AppImage:** update themselves.
- **`.deb`:** the app shows a download link.
- Copies of v1.1.2 and older need one manual install.

### 5. First public release

Windows will be unsigned at first. Publish to a small group, with notes on the warning they'll see.

### 6. Windows signing

Windows uses *code signing*. "Notarizing" is Apple's word.

**SignPath Foundation** signs open-source apps for free. Its rules, read 2026-12-03:

- The app must already be released in the form to be signed, so this step follows step 5.
- It must be actively maintained and have some public reputation. No number is given.
- All parts must have an approved open-source license. **This may be a problem:** OSU's text is
  inside the app. Ask SignPath before relying on it. *Asked 2026-12-07 (email sent by the
  maintainer); waiting on their reply.*
- Two-step login on GitHub and SignPath. A person approves every signing.
- A "Code signing policy" on the home and download pages, naming the team, with SignPath's credit
  line and a privacy statement. This can be written early.
- Windows shows "SignPath Foundation" as the publisher.
- SignPath can refuse. The fallback is Azure Artifact Signing, about $9.99 a month; Windows would
  show the maintainer's legal name.

Signing changes the installer, so the update signature must be made **after** SignPath signs. The
workflow then has to write `latest.json` itself. New signed apps may still get a warning for a while.

## Also needed

- ~~A privacy page~~, ~~`SECURITY.md`, issue forms and a code of conduct~~, ~~license notices
  for the libraries~~: done in audit batch 2, below. `PRIVACY.md` is the text for SignPath too.
- A check that `org.groundwork.desktop` is the right app id. It can't easily change after release,
  because it decides where the app remembers its plan folder.
- A check that the name "Groundwork" isn't already used for similar software.
- ~~Dependabot~~ (batch 2), and ~~`npm run audit` in CI~~ (`audit.yml`, 2026-12-06; `releasing.md`).
- A test of one full update (old version to new) on each system before announcing.

## Notices and repository files (audit batch 2)

The December audit (`audit-2026-12.md`) turned the first three *Also needed* items into findings A-22
and A-25. This is the plan for both, plus N-12. **Status:** proposed 2026-12-06; all four decisions
settled the same day, as proposed. **Built** 2026-12-06. As built: one script,
`scripts/licenses.mjs`, merges Vite's list with the Rust crates into `dist/licenses.json` (each
license text stored once, 1.5 MB). It follows the system being built: Tauri tells it the target,
and a universal Mac build counts both chips. The page's introduction says the source of every
package is on npmjs.com or crates.io, which covers MPL. Still for the maintainer (`SECURITY.md` and `PRIVACY.md`
approved 2026-12-06): turn on private vulnerability reporting in the repository's
settings once it's public.

### License notices (A-22)

What ships, measured on 2026-12-06:
- **86 npm packages bundled into the app**, the two fonts included. Licenses: MIT (74), MIT or
  Apache-2.0 (6), OFL-1.1 (the fonts), Apache-2.0 (pdf.js and one other), ISC, 0BSD.
- **293 Rust crates in the Mac program.** Linux and Windows differ a little. Licenses: mostly MIT
  and/or Apache-2.0, plus Unicode-3.0 (18), Zlib, BSD-3-Clause, Unlicense, and **MPL-2.0 (5)**. MPL
  also asks that the source of those files be available; their crates.io source is, and the notice
  says where.

How:
- **npm side:** Vite 8 can write the licenses of exactly what it bundled (`build.license`). That's
  no new dependency, and it was tried on 2026-12-06: 86 packages, 85 with their license text.
- **Rust side:** a small script, `scripts/licenses.mjs`. It reads `cargo metadata` (part of
  Rust), follows only the dependencies that go into the program (not build tools), and copies
  each crate's own license files. Where a crate ships no file, it uses the standard text of its
  license.
- `npm run build` runs both, so every build carries its notices. CI, release and local builds are
  all covered.
- **In the app:** Settings › About gets *Open-source licenses*, a page listing each package with
  its version and license, and its full text on request. In the browser preview the page says
  the list is made with each build.

### Repository files (A-25)

Drafted by Claude, for the maintainer to review before anything goes public:
- **`SECURITY.md`:** report privately through GitHub's *Report a vulnerability* (turn on private
  reporting) or `support@bravopixels.com`. Only the newest version gets fixes. It also says what
  counts: the plan folder, backups and the updater are in scope.
- **`PRIVACY.md`:** Groundwork collects nothing and has no server. The plan stays in the folder
  the person chose. Checking for updates asks GitHub, which sees the computer's address like any
  website; it's off with one switch. Opening a link opens the browser. Sync is whatever the person
  already uses. The README and the Updates help topic link to it.
- **Issue forms** in `.github/ISSUE_TEMPLATE/`:
  - *Something isn't working*: system, Groundwork version, what you did, what happened.
  - *An idea*: points to ROADMAP first.
  - A contact link to the email, for anything private.
- **Code of conduct** (Decision 3).
- **`.github/dependabot.yml`** (Decision 4).

### docs index (N-12)

`docs/README.md`: one line per file, grouped: how the app works today, design records (dated
decisions, kept as history), and process (releasing, signing, audits).

### Decisions

| # | Question | Proposed | Alternative |
|---|---|---|---|
| 1 | How the notices are made | Vite's `build.license` + own `cargo metadata` script; no new dependency | `cargo about` (a Rust tool, installed in CI) for the Rust side |
| 2 | Where people see them | A *Open-source licenses* page from Settings › About | A text file inside the app only, with no page |
| 3 | Code of conduct | Contributor Covenant 2.1, the common standard, with the support address | A few lines in Groundwork's own words; or none for now |
| 4 | Dependabot | Monthly, one grouped pull request per kind (npm, Rust, Actions). Tauri's packages are left out, because the npm and Rust halves must move together; those are updated by hand | Weekly; or security alerts only, no update pull requests |

## Decisions

| # | Question | Decided 2026-12-03 |
|---|---|---|
| 1 | Where is the Mac app built? | On GitHub, with the Apple certificate and password as secrets |
| 2 | Public contact address | `support@bravopixels.com` |
| 3 | The old repo | Stays as a private archive |
| 4 | The updater | Comes before the other v1.1 features, in the first public release |
| 5 | Updater and restart plugins | Yes, add both |
| 6 | May other people copy and change OSU's text? | **No** (2026-12-06, `NOTICE.md`): permission covers Groundwork only; a fork must get its own permission from OSU or remove it. Still ask SignPath |
