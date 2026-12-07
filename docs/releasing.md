# Releasing

The maintainer's Mac runs the installed Groundwork app with a real plan in it, while
development carries on. This file is how a change gets from the repo into a release, and into that app, and
how real data is kept safe along the way.

## Two apps, two sets of data

| | Installed app | Development |
|---|---|---|
| How it runs | `/Applications/Groundwork.app`, built on GitHub and updated from Settings › Updates | `npm run app:dev` (desktop) or `npm run dev` in a browser |
| App id | `org.groundwork.desktop` | `org.groundwork.desktop.dev` (`src-tauri/tauri.dev.conf.json`); the browser uses the stand-in's pretend folder |
| Remembers its plan folder in | `~/Library/Application Support/org.groundwork.desktop/` | `~/Library/Application Support/org.groundwork.desktop.dev/`, or browser storage |
| Plan folder | the real plan folder | a development plan folder holding a copy of the sample plan, or `?sample` in the browser |

The app id decides where the app remembers its plan folder, so the two never share one.
`npm run tauri dev` on its own would run development code under the installed app's id —
the dev build refuses to start that way and says to use `npm run app:dev`.

**The real plan folder** is the one the installed app remembers. Development tools and Claude
never read or write it; the release script only zips it for a backup.

**The development plan folder** is a copy of the sample plan (`e2e/fixtures/sample-plan/`)
that `npm run app:dev` remembers. To start it over, quit the dev app and copy the sample plan
in again.

Where both folders are on the maintainer's Mac is in the untracked `CLAUDE.local.md`.

## Making a release

```bash
npm run release            # 1.0.0 → 1.0.1, fixes
npm run release -- minor   # 1.0.x → 1.1.0, new features (a ROADMAP milestone)
npm run release -- major   # 1.x.y → 2.0.0, a change in what Groundwork is
```

Run it in a terminal on the maintainer's Mac (it needs GitHub and the real plan folder, so not
inside Claude's sandbox), after the work is committed and pushed. `scripts/release.mjs`:

1. **Checks** — on a Mac, on `main`, nothing uncommitted, in step with `origin/main`;
   typecheck, lint, unit tests and smoke tests pass; Rust passes `cargo clippy` (warnings are
   errors) and `cargo test`. Stops otherwise.
2. **Versions** — bumps `package.json`, `src-tauri/Cargo.toml` and the app's own entry in
   `Cargo.lock` (the app reads its version from `package.json`; CI builds with `--locked`), and
   saves a copy of the sample plan as `e2e/fixtures/released/v<version>/` (see *Data safety*).
3. **Backs up** the plan folder the installed app has open, and every other plan on its list,
   as dated zips in `~/Library/Application Support/Groundwork Backups/` — the open plan as
   `plan <date> before v<version>.zip`, others with their name added. Keeps the backups from
   the newest 20 releases. A listed plan whose folder is gone is skipped with a note; a missing
   open plan stops the release.
4. **Keeps a copy** of the installed app as `Groundwork <installed version>.app` in the backups
   folder (only the latest is kept; see *Rolling back*). The installed app isn't touched, and
   can stay open.
5. **Records** — commits "Release v<version>", tags it `v<version>`, and pushes both. If the
   push fails, it says so: GitHub builds nothing until the tag arrives.

A failure in steps 1–4 undoes the version bump and snapshot.

Then, on GitHub:

6. **The tag starts `release.yml`** (about 20 minutes). It builds two Mac DMGs, one for
   Apple silicon and one for Intel (signed and notarized, `docs/signing.md`), the Windows installer and the Linux AppImage and `.deb`, and
   puts them, with `latest.json`, in a **draft** release.
7. **Check the draft and publish it** as the latest release, not a pre-release
   (`docs/updates.md`). Publishing is what makes the update visible to installed apps.
8. **Update the installed app** from Settings › Updates. It offers its own backup first.

**The one hand install.** v1.3.0 and older were built on the maintainer's Mac and have no
updater. The first release built on GitHub is installed by hand, once: quit Groundwork, open the
DMG from the release, and drag Groundwork onto Applications, replacing the old one. It keeps the
same app id, so it opens the same plan. From then on it updates itself.

Versions 0.2.0–0.15.x were the beta, on the maintainer's Mac; **1.0.0** is the first release
for anyone. Fixes bump the last number, new features the middle one, and a change in what
Groundwork is the first. The sidebar shows the running version ("dev" in development).

## Checking dependencies

`npm run audit` checks the app's shipped npm packages (`npm audit --omit=dev`) and its Rust
crates (`cargo audit`) for known security advisories. Run it before a minor release and when
updating dependencies. `cargo audit` is a one-time install: `cargo install cargo-audit --locked`.

On GitHub, `.github/workflows/audit.yml` runs the same command every Monday, and on any push or
pull request that changes `package-lock.json` or `Cargo.lock` (added 2026-12-06). It fails on a
known vulnerability. "Unmaintained" warnings don't fail it; on 2026-12-06 there were four, all
crates that come in through Tauri (`chrono`, `zbus_names`, `zvariant`, `zvariant_derive`).
GitHub emails a failed weekly run to the maintainer. An advisory with no fix yet can be ignored by
its ID in `src-tauri/.cargo/audit.toml` (Rust) or by upgrading the npm package, with a note here.
The full code audit is planned in `docs/audit.md`.

## Data safety

- **Back up before every update** — step 3 above, and the app's own offer before it installs
  an update. To restore, quit Groundwork, unzip a backup, and choose that folder (or put it
  back in place).
- **Old data must keep loading.** Each release saves the sample plan as it was at that
  version. `src/lib/tauri/releasedPlans.test.ts` opens every saved copy with the current
  code, so a change that would break data saved by an older release fails the tests.
- **Additive fields are safe** (CLAUDE.md, *Conventions*). A change that renames, removes or
  retypes saved data ships with a migration (`docs/migrations.md`).
- **Bad files fail loudly.** A file that doesn't pass its schema stops the plan from opening
  with an error; it is never replaced with an empty one.

## Rolling back

If an update installs but misbehaves when used, put the previous app back. The plan data
stays where it is; only the app changes.

1. Quit Groundwork.
2. Replace the installed app with the one the release kept (change the version to match the
   kept app's name):

   ```bash
   rm -rf /Applications/Groundwork.app && ditto "$HOME/Library/Application Support/Groundwork Backups/Groundwork 0.2.7.app" /Applications/Groundwork.app
   ```

3. Open it. The sidebar shows the version that is running.

The repo still records the bad release (its commit and tag). Fix the problem and release
again — the next version number — rather than deleting the tag.

**Data saved by the newer version.** From 1.0.1, each version notes itself in the plan's
`groundwork.json` when it opens the plan, and an older version opens a plan a newer one has
noted **read-only**: you can read everything, but saves are refused until Groundwork is updated
(docs/audit-2026-11.md, A-04). So after a rollback the plan is safe, but read-only. To edit it
with the older app anyway, restore the backup made before the bad release (step 3 of *Making a
release*), knowing that changes made since are not in it. Versions before 1.0.1 don't check:
rolling back to one of them lets it drop fields it doesn't know about when it saves.

## Before GitHub built the releases

Until 1.3.0, `npm run release` also built, signed and notarized the app on the maintainer's Mac,
and installed it in place of the old one. It changed on 2026-12-06, with the move to the public
repo (`docs/going-public.md`, step 3): building and signing are now only in `release.yml`.
