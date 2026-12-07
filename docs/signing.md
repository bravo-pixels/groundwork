# Signing and notarizing

Groundwork's macOS builds are signed with the maintainer's **Developer ID Application** certificate
and **notarized** by Apple, so macOS opens the app without the "unidentified developer" /
"Apple could not verify" warnings. Planned 2026-10-26, when the Apple Developer account became
active; built the same day. ROADMAP, v1.1: "Signed macOS builds".

Until now `tauri build` has given the app an *ad-hoc* signature (no identity, a new one every
build). A copy built and installed on the same Mac never shows a warning, because nothing marks
it as downloaded; the warnings appear as soon as the app reaches another Mac (download, AirDrop,
USB stick). Signing is what makes a second computer or tester possible.

## Decided

> **Changed 2026-12-06:** the Mac app is now signed and notarized only on GitHub, by
> `.github/workflows/release.yml`, with the certificate and password as secrets in the
> `mac-signing` environment (`going-public.md`, step 3). `npm run release` no longer builds or
> signs, and the keychain item below is no longer used by it. This section and the next are
> kept as the record of how it worked before.

- **Signed and notarized by `npm run release`**, not by hand. Tauri does both during
  `tauri build` when it finds the right environment variables; the release script supplies
  them. No change to `tauri.conf.json`.
- **Notary login is an app-specific password**, kept in the login keychain. The script reads it
  from there at release time. Nothing secret, and no Apple ID, goes in the repo.
- **Development builds stay unsigned.** `npm run app:dev` and `npm run dev` are untouched.
- **No entitlements file at first.** A Developer ID app isn't sandboxed, so file access to the
  chosen plan folder works as it does now. Tauri turns on the hardened runtime by default; the
  web view runs in WebKit's own processes, which don't need extra entitlements. Add one only if
  something breaks in the signed build.
- **Same app id**, so the installed app keeps remembering the real plan folder.

## One-time setup (the maintainer, on their Mac)

1. **Create the certificate.** Xcode → Settings → Accounts → add the Apple ID if it isn't
   there → select the team → *Manage Certificates…* → **+** → *Developer ID Application*.
   (Only the account's Account Holder can create this kind.) Check it arrived:

   ```bash
   security find-identity -v -p codesigning
   ```

   It should list `Developer ID Application: <Name> (<TEAMID>)`. The ten characters in
   parentheses are the Team ID.

2. **Make an app-specific password** at account.apple.com → Sign-In and Security →
   App-Specific Passwords. Name it "Groundwork notarization".

3. **Store it in the keychain** (replace the address with the Apple ID; it asks for the
   password, so it never appears in shell history):

   ```bash
   security add-generic-password -s "Groundwork notarization" -a "you@example.com" -w
   ```

## What the release script does

`scripts/release.mjs` (built 2026-10-26):

1. **Checks** (before the version bump) — finds exactly one `Developer ID Application`
   identity, reads the Team ID from its name, and reads the account and password from the
   "Groundwork notarization" keychain item. Stops with the setup step to do if any is missing.
   The first time, macOS asks whether `security` may use the keychain item — choose
   *Always Allow* so later releases don't ask.
2. **Build** — runs `tauri build` with `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`
   and `APPLE_TEAM_ID` set for that one command. Tauri signs, uploads to Apple, waits for the
   notary (usually a few minutes; needs the network, which the release already does), and
   staples the ticket to the app. A notary rejection fails the build, so the version bump is
   undone.
3. **Verify** (before the backup and install) — `codesign --verify --deep --strict`, `xcrun
   stapler validate`, and `spctl --assess --type execute`, which must report
   `source=Notarized Developer ID`. Any failure undoes the version bump and leaves the
   installed app alone.

The first signed release replaces an ad-hoc app with a signed one. macOS may ask once more for
permission to reach folders it guards (Desktop, Documents, iCloud Drive); the real plan folder
isn't in one, so likely nothing appears.

## Checking a signed build by hand

After the first signed release, open the installed app, confirm the real plan opens, add and
view a photo and a PDF map, print to PDF, and quit and reopen. Then zip the app, AirDrop or copy
it to another account or Mac, and open it there: there should be no warning. If the signed app misbehaves, put the previous app back
(`docs/releasing.md`, *Rolling back*); the usual fix is a small entitlements file.

## Later

- **The DMG.** `bundle.targets` is `"all"`, so a `.dmg` is built too. Tauri notarizes the
  `.app`; before a DMG is handed to anyone, notarize and staple the DMG itself
  (`xcrun notarytool submit --wait`, `xcrun stapler staple`) — or switch the target to `app`
  until then to save build time.
- **Windows signing** needs its own certificate; waits for a Windows build.
- **The updater** (ROADMAP v1.1) needs signed builds; it also needs its own Tauri update key,
  separate from Apple's certificate.
