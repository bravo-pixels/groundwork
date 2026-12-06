# Settings

**Status:** designed 2026-11-10; decisions settled the same day, all as proposed. **Built**
2026-11-10. As built: each section stays in the feature that owns it (`BackupSection` in
`features/backup`, `PlansSection` in `features/plans`; appearance and About in `features/settings`).
About carries the license and OSU notice, in the wording of `NOTICE.md` (added 2026-12-06).

ROADMAP.md, v1.0 *Cross-cutting*: "Settings page."

Most people will have one plan and rarely touch any of this, so it shouldn't take up the sidebar.
Managing plans, backups and appearance all move to one quiet page. This builds on `docs/plans.md`
and `docs/backup.md`, and ships with them as v0.10.0.

## Where it stands

- *Your plans and backups* (unreleased) is a page under *Records*, and a plan switcher sits at the
  top of the sidebar.
- The theme is a light/dark toggle in the title bar's corner. It follows the system only until
  someone first clicks it, and then there's no way back. It also doesn't change when the system
  does.
- `docs/windows-and-linux.md`, Phase 2, already needs the toggle moved, because the title bar is
  macOS-only.
- The app doesn't yet carry the OSU credit and "not an official OSU product" statement that going
  public requires. *(Added to About on 2026-12-06.)*

## What changes in the sidebar

The switcher goes. The top of the sidebar shows the logo and, under it, the open plan's name as
plain text (with its restored date, if it's a restored copy). *Your plans and backups* leaves
*Records*. **Settings** is the last entry, on its own, above the version number.

## The page

One page at `/settings`, in this order:

```
Settings

Appearance
  Theme        ( ) Match this computer  ( ) Light  ( ) Dark
  Text size    ( ) Standard  ( ) Large  ( ) Larger

Menu order        (docs/sidebar.md, *Your own order*; added 2026-12-05)

Section progress  (docs/overview.md, *Turning them off*; added 2026-12-05)
  [x] Show each section's progress

Your plans
  Each plan is its own folder. Removing one from this list leaves
  its folder where it is.
  ┌───────────────────────────────────────────────────────┐
  │ Oak Hollow (open now)                                 │
  │ ~/Documents/Oak Hollow               Show in Finder   │
  ├───────────────────────────────────────────────────────┤
  │ Back forty                                            │
  │ ~/Documents/Back forty   Open · Show in Finder · Remove │
  ├───────────────────────────────────────────────────────┤
  │ Old place (can't be found)         Find it… · Remove  │
  └───────────────────────────────────────────────────────┘
  [ Start a new plan… ]  [ Open a plan folder… ]

Back up and restore
  Back up Oak Hollow              [ Save a backup… ]
                                  [ Back up all my plans… ]
  A copy to read or share         [ Save a readable copy… ]
  Restore                         [ Restore from a backup… ]

About Groundwork                    [logo]
  Version 0.10.0
  MIT license, © BravoPixels; OSU's course material is © OSU,
  used with permission, not MIT; not endorsed by OSU (NOTICE.md)
  Open-source licenses (a link to /settings/licenses; added 2026-12-06, docs/going-public.md)
  License and source: github.com/bravo-pixels/groundwork (a link; added 2026-12-05)
```

The buttons do what they do today (`docs/plans.md`, `docs/backup.md`). The Welcome screen keeps
*Restore from a backup*.

## Decisions (settled 2026-11-10, all as proposed)

1. **Keyboard shortcut and menu.** *Proposed:* **Settings…** in the app menu with ⌘, (Ctrl+, on
   Windows and Linux), the convention on every system. *Alternative:* sidebar only.
2. **The title-bar toggle.** *Proposed:* remove it, so theme lives only in Settings. It also takes
   care of that Windows and Linux item. *Alternative:* keep it as a shortcut on macOS.
3. **Text size.** *Proposed:* include it: Standard, Large, Larger. Many landowners are older, a
   plan involves a lot of reading, and the layout is sized in `rem`, so one setting scales it all.
   Printing isn't affected. *Alternative:* leave it to the system.
4. **The About section.** *Proposed:* build it now with the version and license, leaving a marked
   place for the OSU wording, which waits on OSU's reply. *Alternative:* add About when the reply
   comes.
5. **Sidebar plan name.** *Proposed:* plain text, as asked. *Alternative:* a link to Settings.

## Considered and left out

- **Per-plan details** stay with the plan: owner, guidelines and the like belong in the plan's own
  pages, because Settings is about the app on this computer.
- **Print defaults:** the print page already has its choices.
- **Date formats, units, languages:** nothing needs them yet.
- **Later, when their features exist:** *Check for updates* (ROADMAP v1.1) and *Annual review
  reminders* (v1.2) join this page.

## How it's built

- `Theme` becomes a preference of `"system" | "light" | "dark"`, plus the resolved light or dark
  for the page. `"system"` listens to `prefers-color-scheme` and changes along with it. A stored
  `"light"` or `"dark"` carries over; nothing stored means `"system"`.
- Text size sets `font-size` on `<html>`, with `@media print` holding it at standard. Stored beside
  the theme: both are conveniences of this computer, not part of a plan.
- `BackupPanel` splits into sections under `src/features/settings/`. `PlanSwitcher` and
  `dropdown-menu.tsx` go; *Find it…*, *Start a new plan…* and *Open a plan folder…* move to
  `PlansList`.
- Route `/backup` becomes `/settings`. Nothing saved refers to it.
- `docs/design-notes.md`, *Dark mode*, changes to say where the control lives.
