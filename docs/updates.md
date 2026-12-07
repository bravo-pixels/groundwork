# Updates

**Status:** built 2026-12-03. First real update 2026-12-06: v1.3.1 to v1.3.2 on the maintainer's
Mac (Apple silicon), from Settings › Updates. Not yet tried on Intel, Windows or Linux. Plan: `going-public.md`, step 4.

## What the user sees

- When Groundwork opens, it asks GitHub for the newest version. If it can't reach GitHub, it says
  nothing.
- A newer version shows as a link at the bottom of the sidebar, leading to Settings → *Updates*.
- Settings has *Check now*, an off switch, and *Install and restart…*.
- Before installing, it offers to back up every plan. If a backup fails, nothing is installed.
- Mac, Windows and AppImage copies update themselves. A `.deb` copy gets a link to the download page.

## How it works

- `tauri.release.conf.json` holds the updater's settings. Only GitHub's release builds use it, with
  `VITE_GROUNDWORK_UPDATES=1`. Builds made on a developer's computer have no updater.
- `scripts/update-manifest.mjs` writes `latest.json`, with each file's address and signature. It
  becomes the live one when the draft release is published. Publish it as a normal release, not a
  pre-release, and mark it as the latest.
- From v1.3.2 each Mac chip has its own update file (`going-public.md`, "Mac downloads by chip"). A
  copy asks for the one matching the chip it's running on, so the universal v1.3.1 moves to the
  right one by itself.
- The app refuses a download whose signature doesn't match the public key built into it, or was
  signed for a different version (`requireSignedVersion`). This stops an old release being passed off
  as a new one.

## One-time setup (the maintainer)

Done 2026-12-04: the public key (ID `8ADF3F64F22711CC`) is in `tauri.release.conf.json`, and both
secrets are in the repo's Actions secrets.

1. Make the key and choose a strong password (the command asks for it):

   ```bash
   npx tauri signer generate -w ~/groundwork-update.key
   ```

2. Put the contents of `~/groundwork-update.key.pub` in `pubkey` in `tauri.release.conf.json`. It is
   public.
3. Put the contents of `~/groundwork-update.key` in the GitHub secret `TAURI_SIGNING_PRIVATE_KEY`, and
   the password in `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
4. Keep an offline copy of both, then delete the key from the home folder. **If the key is lost,
   installed copies can never update again.** If it leaks, someone else could sign an update.

## Later

- Once Windows signing exists, sign the installer first and make its `.sig` afterwards, with `tauri signer sign
  --app-version`, or the app will refuse it.
