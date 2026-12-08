# Contributing to Groundwork

The most useful contributions are running the app, telling us what breaks, and telling us what feels wrong.

## Setting up a development environment

You will need:

- **Node.js 22.12 or newer** (24 is what the automated checks use). Install from [nodejs.org](https://nodejs.org) or via a version manager like `nvm` or `fnm`.
- **Rust (stable).** Install from [rustup.rs](https://rustup.rs). Run `rustup update` once installed.
- **Platform build tools:**
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`)
  - **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
  - **Linux:** see [Tauri's Linux prerequisites](https://tauri.app/start/prerequisites/#linux)

Then:

```bash
git clone https://github.com/bravo-pixels/groundwork.git
cd groundwork
npm install
npm run app:dev
```

`npm run app:dev` runs the desktop app under its own development app id, so it never touches a plan folder an installed Groundwork uses. The first run is slow — Rust compiles from scratch. Later runs are fast.

To work on the interface in a browser instead, run `npm run dev` and open `http://localhost:1420/?sample` for a filled-in, made-up plan (`docs/sample-plan.md`).

## Repository layout

See [CLAUDE.md](CLAUDE.md) for the full layout and conventions. In short:

- `src/` — the React + TypeScript app
- `src-tauri/` — the Rust shell
- `program-resources/` — static JSON for the shipped Land Steward canon: OSU's course text, © Oregon State University and not MIT-licensed (see `NOTICE.md`). Keep all of OSU's text here, never in code
- `docs/` — architecture notes and design decisions

## Making a change

1. Check [ROADMAP.md](ROADMAP.md). If your change is not on the roadmap, open an issue first to discuss.
2. Create a branch.
3. Make the change. Follow the conventions in [CLAUDE.md](CLAUDE.md).
4. Run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run test:e2e` before opening a pull request.
5. Update `ROADMAP.md` if the change completes or reshapes a roadmap item.

## Code style

- TypeScript strict mode. No `any` without a comment explaining why.
- Match the formatting of the code around your change; `npm run lint` catches the rest.
- Small, focused commits with clear messages.

## Reporting bugs

Open an issue and choose *Something isn't working*; the form asks for what helps: your system,
the Groundwork version (in Settings), and what you did, expected and saw. If your `groundwork.json`
seems relevant, include it with anything private taken out.

Groundwork keeps a short problem log on your computer. *Copy the log* in Settings › About puts it
on the clipboard, ready to paste into the form. It leaves out names, notes and folder locations,
but read it over before you paste it.

Report a security problem privately instead, as [SECURITY.md](SECURITY.md) describes. For
anything else you'd rather not post publicly, email
[support@bravopixels.com](mailto:support@bravopixels.com).

## Reporting design or copy issues

These are equally welcome. Open an issue tagged `design` or `copy`. A screenshot helps enormously.

## Suggesting features

Open an issue tagged `enhancement`. Groundwork tries to stay small and focused; not every good idea belongs in the app. See the "Explicit non-goals" section of [ROADMAP.md](ROADMAP.md) for the shape of what does not fit.

## License

By contributing, you agree that your contributions will be licensed under the MIT License. See [LICENSE](LICENSE).
