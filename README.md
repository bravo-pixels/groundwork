# Groundwork

A desktop application for creating and maintaining a Land Steward Property Management Plan — the written strategy that helps rural landowners care for their land.

Groundwork is the digital counterpart to the paper-based planning process taught by the [Oregon State University Extension Service Land Steward Program](https://extension.oregonstate.edu/). It is offered as an alternative for landowners who prefer to work digitally, and as a gift back to the community that developed the Land Steward materials.

> **Status:** the whole plan works, and has been in real use on macOS since well before version 1.0. Windows and Linux builds are new: they're built and tested automatically, but not yet tried by hand. Reports from those systems are very welcome. What's next is in [ROADMAP.md](ROADMAP.md).

## What it does

Groundwork walks a landowner through the same planning process as the paper plan:

- Property information and a map with named zones
- A vision statement and stewardship values worksheet
- Resource assessments for forests, wildfire risk, wildlife habitat, streams, water systems, soil, pastures, and economics
- Major goals and timebound priority actions
- Photo-based monitoring of change over time
- An annual review to keep the plan alive
- Printing for the three-ring binder, or Save as PDF

Alongside the plan itself, Groundwork holds the things that would otherwise be stuffed into a binder's pockets: contacts, receipts, permits, saved links to helpful videos and articles, and hand-drawn sketches.

## Design principles

- **The user owns their data.** Your plan lives as regular files in a folder you choose. No account, no server, no subscription.
- **Approachable.** Built for a landowner at a kitchen table, not a software developer.
- **Faithful to the paper plan.** Someone who has done the paper version should feel at home.
- **Boring technology.** Well-supported libraries; nothing exotic. This app should still run in ten years.

## Requirements

- macOS 10.15 or later (Apple silicon or Intel), Windows 10 or later (64-bit), or a 64-bit Linux desktop
- Roughly 50 MB of disk space for the app itself
- A folder somewhere on your computer for your plan. If you want the plan to sync between devices, put that folder inside iCloud Drive, Dropbox, Google Drive, OneDrive, Syncthing, or any other file-sync service you already use.

## Installation

Download the installer for your system from the [Releases](https://github.com/bravo-pixels/groundwork/releases) page:

- **macOS:** the `Mac-Apple-silicon.dmg` or the `Mac-Intel.dmg`, for your kind of Mac. To check which you
  have, choose Apple menu › *About This Mac*: it shows *Chip: Apple M…* for Apple silicon, or
  *Processor: …Intel…* for Intel. Both are signed and notarized by Apple, so they open without a
  security warning.
- **Windows:** the `-setup.exe`. It isn't signed yet, so Windows may warn that it's from an unknown publisher. Choose *More info*, then *Run anyway*.
- **Linux:** the `.AppImage`, or the `.deb` for Debian and Ubuntu.

Once installed, Groundwork checks for new versions when it opens (you can turn that off in Settings) and asks before installing one. A `.deb` copy points you to the download page instead.

Groundwork can also be built from source: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

Groundwork is built with [Tauri](https://tauri.app), React, and TypeScript. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to set up a development environment and contribute.

## Privacy and security

Groundwork collects nothing and works without an internet connection; it only asks GitHub whether
there's a new version, which you can turn off. See [PRIVACY.md](PRIVACY.md). To report a security
problem privately, see [SECURITY.md](SECURITY.md).

## Contact

Questions, ideas or problems: open an issue, or email [support@bravopixels.com](mailto:support@bravopixels.com).

## License

Code: MIT License, © 2026 BravoPixels (see `LICENSE`).
OSU Extension Land Steward Course material: © Oregon State University, used
with permission. This material is **not** MIT-licensed. See
[`NOTICE.md`](NOTICE.md) for details.

## Acknowledgments

Groundwork exists because of the [OSU Extension Land Steward Program](https://extension.oregonstate.edu/) and the rural-resource guidelines developed by Rachel Werling, Max Bennett, and the Land Steward working group. The paper plan works. This app is only a different way to fill it out.
