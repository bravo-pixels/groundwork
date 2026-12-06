# Your plans

*The switcher described here moved into Settings before release, and the sidebar now just names the
open plan: see `docs/settings.md`. The plan list and how each action behaves are as written.*

**Status:** designed 2026-11-10; the model (one folder per plan) and the decisions below settled
the same day, all as proposed. **Built** 2026-11-10. As built: *Start a new plan* asks for the
property's name first, since it names the folder, and the property step comes pre-filled; that
step offers *Back to <plan>* for changing your mind. On the Welcome screen a restore just opens,
with nothing to stay in. Every listed plan is granted at startup, so each can be checked for being
where the list says.

Two needs turned out to be one feature. Someone with two properties needs two independent plans.
Someone who restores a backup needs to get back to the plan they were in: as of v0.9.0, restoring
is one-way, because the app forgets the earlier folder.

## The model

**A plan is a folder. Groundwork keeps a list of your plans, and one is open at a time.**

- Two properties are two plans, in two folders. Nothing is shared between them.
- A restored backup is one more plan on the list.
- The list belongs to the app on this computer, in `app-settings.json`. Plan folders don't change.
- The storage layer's support for several properties in one folder stays as it is, unused. A folder
  listing more than one still opens the first. No version of the app has made one.

Considered and turned down: several properties inside one folder. Restoring would have to merge,
overwrite or duplicate a property whose id is already there, and one property couldn't be copied,
shared or backed up alone.

## What it looks like

The top of the sidebar shows the open plan. Clicking it opens the list:

```
Oak Hollow                                ⌄
┌──────────────────────────────────────────┐
│ ✓ Oak Hollow                             │
│   Oak Hollow, restored 2026-11-10        │
│   Madrone Hollow                         │
│   Back forty (can't be found)   Find it… │
│ ──────────────────────────────────────── │
│   Start a new plan…                      │
│   Open a plan folder…                    │
│   Restore from a backup…                 │
│   Manage your plans…                     │
└──────────────────────────────────────────┘
```

*Manage your plans* is a section on the *Back up and restore* page, renamed *Your plans and
backups*: each plan with its folder, *Show in Finder* and *Remove from this list*. Removing never
deletes a folder, and says so.

## Export and import

The zip format doesn't change, so v0.9.0 backups keep working. **One zip always holds one plan.**

**Backing up** always means the open plan, and the page names it: *Back up Oak Hollow*. The
readable PDF is the same: the open plan.

**Back up all my plans…** (Decision 1) asks for one folder and saves one zip per plan into it,
named as usual, never overwriting (" 2" is added if needed). Not one combined zip: that would need
restore to choose among plans. Names aren't asked for, one dialog per plan being what this avoids;
the confirmation lists each file and links to the folder. A plan that can't be found is skipped and
reported.

**Restoring** always unpacks into a new folder and adds a plan to the list, wherever it starts
from: the switcher, the page or the Welcome screen.

| Situation | What happens |
|---|---|
| A backup of a plan not on this computer | Added to the list |
| A backup of a plan already on the list | Added as a separate plan, labelled "restored <date>". The original isn't touched |
| The same backup restored twice | Two separate copies. Folder names get " 2" |
| A new computer | The list starts empty. Restore each backup, or *Open a plan folder* for synced folders |
| Going back to an older version | Restore it, carry on there, and remove the other from the list if it's no longer wanted |
| The zip doesn't open, or holds no plan | Refused as now. Nothing added |

**After restoring** (Decision 2), the confirmation offers *Open it now* or *Stay in Oak Hollow*.
Either way it's on the list, which replaces v0.9.0's *Not now* and its note about a leftover folder.

**Opening a plan folder** checks with `checkPlanFolder` before adding it, and refuses a folder
inside another plan. **Starting a new plan** asks where, makes a new folder named after the
property, and runs the existing property step.

## How it's built

- `app-settings.json` gains `plans: [{ path, name, restoredOn }]`, defaulting to empty, alongside
  `planFolderPath` (the open plan). On load, an open plan missing from the list is added, so
  existing installs need no migration. `name` is a copy, refreshed when the plan opens and when the
  property is saved.
- `setPlanFolderScope` stops forbidding the previous folder, since Tauri's forbids can't be undone
  and they block going back (`docs/backup.md`, *Known limit*). Each folder is granted when it's
  opened. Access lasts until the app quits, and only ever covers folders the user chose.
- Switching reuses `switchPlanFolder`. Local-storage conveniences stay per computer, not per plan.
- The zip commands in Rust don't change.

## Decisions (settled 2026-11-10, all as proposed)

1. **Back up all my plans.** *Proposed:* include it, because several backups are this model's one
   real cost. *Alternative:* later, on request.
2. **After a restore.** *Proposed:* ask, *Open it now* or *Stay in <plan>*. *Alternative:* always
   open it.
3. **Where the switcher lives.** *Proposed:* top of the sidebar, so the open plan is always named.
   *Alternative:* only on *Your plans and backups*.
4. **Release.** *Proposed:* v0.10.0, all together, since it closes v0.9.0's one-way restore.
   *Alternative:* first a small release with *Open a plan folder* only, then the rest.

## Testing

- **Unit:** the list (add, remove, dedupe, name refresh, an existing install's first load); labels;
  never overwriting in *Back up all*.
- **Smoke:** two plans and switching both ways; restore, stay, then open; remove from the list;
  a plan that can't be found.
- **By hand in the dev app:** switch away and back in one session, which the browser stand-in can't
  show because it has no permissions.

## Not in this plan

- Two plans open at once, or in separate windows.
- Contacts or references shared between plans.
- Moving or deleting plan folders from inside the app.
- Merging plans.
