# Reminders

**Status:** proposed 2026-11-11; all five decisions settled the same day, as proposed. **Built** 2026-11-11
as below; *Add to calendar* (Decision 2) is designed in `docs/calendar.md`. Follows the timeline (`docs/timeline.md`,
*Reminders*), which left open how a reminder reaches the landowner.

A *Remind me* choice on things that come round with the seasons: an action's start or target end,
a photo point to retake, an upkeep note, and the annual review (already shown on Overview and the
timeline). This page weighs the two ways to deliver them, system notifications and reminders inside
the app; the landowner chose the second.

## What system notifications would take

Checked 2026-11-11 against Tauri's notification plugin (`tauri-plugin-notification`, v2):

- **It can't schedule on the desktop.** Its desktop code says the scheduling options "are
  ignored": a notification shows the moment it's sent. Scheduling works only on iOS and Android.
- **So Groundwork would have to be running** to send one, and it isn't running most of the time.
  A landowner opens it a few times a season, not every day.
- **Firing while closed means a helper outside the app,** a different one on each system: a
  macOS launch agent, a Windows scheduled task, a Linux systemd timer or cron job. Each has to be
  installed, kept in step with the plan's reminders, removed on uninstall, and tested on that
  system. The helper would also have to read the plan folder while the app is closed, which the
  storage rules (everything through the adapter) don't allow for.
- **Each system asks permission,** and the answer can be changed in its settings at any time.
  On Windows it "only works for installed apps"; on macOS a notification can be silenced by Focus.
- **New code everywhere:** the plugin (a dependency), Rust commands and their TypeScript
  wrappers, a browser-shim case, and per-system packaging.

Notifications while the app is open are easy, but then the landowner is already looking at
Groundwork, and a note on Overview says the same thing more calmly.

## What in-app reminders would take

- **A *Reminders* note at the top of Overview** when something is due: "Fall is here: retake the
  photo at the north gate; start *Release the big oaks*." Each line links to its page.
- **A mark on the item's timeline row,** so the timeline shows which things you asked to be
  reminded of.
- **Due when the season it names arrives,** by the timeline's season rules (`seasonOfMonth`),
  worked out each time the app opens; nothing to schedule and no clock to keep running.
- **Dismissed with *Done for this season*,** stored in the plan, so it doesn't come back until
  next time (each year, for repeating ones).
- **Pure TypeScript,** in the style of `timelineRules.ts`: no dependency, no Rust, no permission
  prompt, and the same on every system, which matters once Windows and Linux builds come
  (`ROADMAP.md`, after v1.0).

The cost is plain: **a reminder is seen only when Groundwork is opened.** For seasonal land work,
where "this fall" is the unit of time, that's usually soon enough. For a landowner who doesn't open
the app for months, nothing nudges them.

## A middle way: add it to your own calendar

To reach someone who hasn't opened the app, without building notifications: **Add to calendar**
saves a calendar file (`.ics`, plain text that Apple Calendar, Outlook and Google Calendar all
open). Their calendar then reminds them, on every device they own, through the notification
system they already use. Groundwork writes a file and is done: no dependency, no Rust beyond the
save dialog it already has, and nothing to keep in step afterwards. A repeating reminder becomes a
yearly event.

The catch: once the file is opened, the calendar's copy is separate. Changing the date in
Groundwork doesn't move the calendar event.

## Decisions

1. **How reminders reach the landowner.** *Settled, as proposed:* in the app only (Overview note, timeline
   mark). *Alternatives:* system notifications as well (see above for what that takes); or
   notifications only while the app is open.
2. **Add to calendar.** *Settled, as proposed:* yes, as a later step once in-app reminders are in use, from an
   item's page and from the timeline. *Alternative:* not at all.
3. **What can have a reminder.** *Settled, as proposed:* actions (when they start, or when they're due), photo
   points (retake each chosen season; a new field, empty by default, so no migration), and upkeep
   notes from monitoring visits (each chosen season). The annual review keeps the reminder it
   already has. *Alternative:* actions only to begin with.
4. **One-off or repeating.** *Settled, as proposed:* action reminders are one-off; photo point and upkeep
   reminders repeat every year in their season. *Alternative:* a repeat choice on every reminder.
5. **Release.** *Settled, as proposed:* in-app reminders ship as v0.12.0; the calendar file follows on its own.
   `ROADMAP.md`'s v1.2 line, "Annual review reminders (native notifications)", changes to match.

## How it's built

**Stored beside the thing it's about,** as new fields with empty defaults, so old plans load
unchanged and keep their `schemaVersion` (no migration):

| Where | New field | Means |
| --- | --- | --- |
| Action (`actions.json`) | `remind: ("start" \| "due")[]`, default `[]` | Remind me when its start season comes, when its due season comes, or both. |
| Photo point (`photo-points.json`) | `retakeEach: Season[]`, default `[]` | Remind me to retake it each of these seasons ("each fall"). |
| | `reminderDone: { year, season } \| null`, default `null` | The last season it was marked done. |
| Monitoring visit (in `actions.json`) | `remindEach: Season[]`, default `[]` | Remind me of this visit's upkeep each of these seasons. |
| | `reminderDone: { year, season } \| null`, default `null` | As above. |

**When one is due** (`src/features/reminders/reminderRules.ts`, a pure function of the plan and
today, like `timelineRules.ts`):

- An action's *start* reminder: once the season of its start date arrives, while it's still
  planned. Its *due* reminder: once the season of its target end arrives, until it's done or
  dropped. A one-off reminder that's past its season stays up until it's dealt with.
- A photo point's: in each chosen season, unless it's been marked done for that season, or a
  photo taken at that point is dated in it, which counts as done.
- Upkeep's: in each chosen season, from the action's latest visit only (the one the timeline's
  *Upkeep* list shows), unless marked done for that season.

**Done for this season:** on a one-off action reminder it takes that choice out of `remind`; on a
repeating one it sets `reminderDone` to this season. Either way the item's own page can turn it
back on.

**Screens:**

- Overview: a *Reminders* note at the top when anything is due, each line linking to its page,
  with *Done for this season* beside it.
- Sidebar: "2 reminders" beside *Overview* while any are due, so they're noticed from any page
  (added after the first try-out, when the sidebar is where the landowner looked).
- Timeline: a small bell on rows with a reminder set, with "Reminder on" for screen readers.
- An action's page: *Remind me* with two checkboxes, when it starts and when it's due, beside its
  dates (each disabled until that date is set). A photo point's page: *Remind me to retake it*,
  with the four seasons. A monitoring visit's *Follow-up*: the same four seasons.
- Print leaves reminders out; they're about the screen.

**Sample plan:** a start reminder on *Release the big oaks*, a fall retake on one photo point, and
a fall upkeep reminder on the pump house roof, so `?sample` shows the Overview note.

**Testing:** unit tests for every rule above with fixed dates (season arrived, not yet, past and
still up, marked done, a photo in the season, December's winter); smoke: the Overview note links
to its item and *Done for this season* clears it.

## Not part of this

- Email or text reminders: they'd need a server, which Groundwork doesn't have by design.
- Reminders at a time of day: plan dates go no finer than a day, and seasons are the norm.
