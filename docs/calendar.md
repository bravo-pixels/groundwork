# Add to calendar

**Status:** proposed 2026-11-12; all decisions settled the same day (1, 3, 4 as proposed; 2 changed
by the user from all-day events to short 9 a.m. reminders). **Built** 2026-11-12 as below.
As built, beyond the plan: a one-off date whose day has gone but whose span hasn't (a Fall 2026 due
date, after November 1) goes on tomorrow, since an event in the past reaches no one; a date whose
span ends today or earlier is left out. Repeating reminders and the review start the next time
their day comes round, from tomorrow on. The dialog is opened with its own state rather than
`DialogTrigger`, because `Button` has no `forwardRef` under React 18.

`ROADMAP.md`, v1.2: "*Add to calendar*: save a reminder as a calendar file". It was settled as
Decision 2 of `docs/reminders.md`: reminders stay in the app, and a calendar file reaches the
landowner who doesn't open Groundwork for months, through the calendar and alerts they already use
on every device.

## Where it stands

- **What's dated in a plan** (all worked out from the plan, never stored as events):
  - Priority actions: `startDate` and `targetEndDate`, plan dates that are usually seasons ("Fall
    2026"), sometimes a month, a bare year, or rarely a day.
  - Reminders the landowner turned on (`docs/reminders.md`): an action's `remind` (start, due),
    a photo point's `retakeEach` seasons, and the upkeep on an action's latest monitoring visit
    (`remindEach` seasons). Retakes and upkeep repeat every year.
  - The annual review, due each year from January for the year just past (`reviewDue`), once the
    plan is a year old.
- **The season rules** are in `src/lib/schema/planDate.ts`: spring is March–May, summer June–August,
  fall September–November, and winter December–February, stored under the year it ends in and
  written with both years (`{ year: 2027, season: "winter" }` is *Winter 2026–27*, `winterYears`).
  `planDateSeason`, `planDateSortKey` and `planDateEnd` give a date's season, first day and last day.
- **The timeline** (`timelineRules.ts`) already decides what's upcoming, what's late, and what's
  done or dropped; **reminders** (`reminderRules.ts`) decide what's set. The calendar reuses both
  rather than inventing a third set of rules.
- **Saving outside the plan folder** already happens for backups: `src/lib/tauri/zipFolder.ts`
  wraps the dialog plugin's `save`, and the chosen path is granted to the app's file access by the
  dialog. The browser shim answers `plugin:dialog|save` and `plugin:fs|write_text_file`.

## What goes into the calendar

*Settled (Decision 1):* everything with an upcoming date, so the calendar shows the plan's year at a
glance, plus the repeating reminders, all in **one file** (not a file per item).

| From the plan | Calendar event | Repeats |
| --- | --- | --- |
| A planned action's start date | "Start: Release the big oaks from the fir" | no |
| An action's target end (planned or in progress) | "Due: Fence the creek through the pasture" | no |
| A photo point with *Remind me to retake it* | "Retake the photo at the north gate", one per chosen season | yearly |
| Upkeep with a reminder on the latest visit | "Upkeep: Replace the pump house roof" (the follow-up text as the note) | yearly |
| The annual review | "Annual review of the year just past" | yearly |

Left out: done and dropped actions; dates already over (a late action is shown in the app, and an
event in the past reaches no one); a start date once the action is in progress; undated actions.

Each event's note says where it came from and what the plan says, in the plan's own words:
"From your Groundwork plan, Oak Hollow. Planned for Fall 2026. Who: Me, with Dale. 2 of 5 steps
done." No link back into the app (it has no web address to link to).

## How a season becomes calendar events

Calendar events need a day; a plan date is usually a season. So every event is **a reminder on one
day: a 15-minute event at 9:00 a.m. with an alert at 9:00**, and its title or note keeps the season
in words. Not an all-day event and never one spanning the season (*settled, Decision 2*: the user
asked for reminders, not events that span days and weeks). The time is written as local "floating"
time (`DTSTART:20260901T090000`, no time zone), so it's 9 a.m. wherever the landowner's calendar is,
with no time-zone table in the file. `TRANSP:TRANSPARENT` keeps it from marking them busy.

*Settled (Decision 2):* **a start on the first day of its span; a due date on the first day of its
span's last month**, so the nudge comes while there's still a month to finish.

| Plan date | Start event on | Due event on |
| --- | --- | --- |
| Fall 2026 | September 1, 2026 | November 1, 2026 ("due by the end of Fall 2026") |
| Winter 2026–27 (stored 2027) | December 1, 2026 | February 1, 2027 |
| June 2027 | June 1, 2027 | June 1, 2027 |
| October 15, 2026 | October 15, 2026 | October 15, 2026 |
| 2028 (bare year) | January 1, 2028 | December 1, 2028 |

Repeating reminders fall on the first day of their season each year (fall: September 1; winter:
December 1). The annual review falls on January 15 each year, starting the January after the plan's
first year.

**Alerts:** each event carries one alert at its start (a `VALARM`, `TRIGGER:PT0M`). Apple Calendar
and Outlook keep it; Google Calendar drops alerts from imported files and uses that calendar's own
default for timed events instead. The 9 a.m. is fixed, not a setting: plan dates go no finer than a
day (`docs/reminders.md`, *Not part of this*), and the time only exists so the alert has a moment
to fire.

## One file, not a subscription

A **one-time file**, saved when asked. A subscription (a calendar that refreshes itself) needs the
calendar app to fetch the file from a web address; Groundwork has no server by design, and calendar
apps don't subscribe to a file on disk. A plan folder in iCloud Drive or Dropbox has no stable public
address either. So: not offered.

## Updating and re-exporting

The landowner changes the plan; the calendar's copy doesn't move. Two things help:

- **Stable identities.** Each event's `UID` is built from what it's about, never random:
  `action-<actionId>-start@<propertyId>.groundwork`, `…-due`, `retake-<pointId>-<season>`,
  `upkeep-<actionId>-<visitId>-<season>`, `review`. Saving again gives the same event the same `UID`,
  with a fresh `DTSTAMP`, so calendars that match on `UID` update it rather than adding a second
  copy. Which calendars do that on import is to be checked by hand during the build (Apple Calendar
  first, then Google Calendar's web import); Outlook is known to add copies.
- *Settled (Decision 4):* **a calendar of its own.** The save message suggests adding the
  file to a new calendar called "Groundwork", and to refresh, deleting that calendar and adding the
  new file. Removed items (an action dropped since) can't be taken out by any import, so a clean
  replacement is the only way that's always right.

Nothing about the export is stored in the plan: no "last added" date, no list of what was sent.

## Where the button lives

*Settled (Decision 3):* **on the Timeline page**, beside *Print this section*:
*Add to calendar…*. It opens a short dialog that says what will go in ("7 things: 4 action dates, 2
repeating reminders, the annual review"), with *Save calendar file…*. After saving: "Saved
*Groundwork calendar Oak Hollow.ics*." with *Open in Calendar* (opens the file in the system's
calendar app, which asks which calendar to add it to) and a line for Google Calendar users ("In
Google Calendar on the web: Settings → Import, and choose this file").

`docs/reminders.md` Decision 2 also named "an item's page". Left out (Decision 1): one button that
sends the whole plan in one file is simpler to explain, and replacing the Groundwork calendar keeps it
right. A per-row button on the timeline was offered and turned down.

## How the file is saved

- **Save dialog** through a new wrapper, `src/lib/tauri/calendarFile.ts`, like
  `chooseBackupDestination`: `save({ title: "Add to calendar", defaultPath: "Groundwork calendar
  Oak Hollow.ics", filters: [{ name: "Calendar file", extensions: ["ics"] }] })`, then
  `writeTextFile` to the chosen path. The dialog grants that path, so no Rust and no new
  capability for the write. Not through the storage adapter: the file isn't part of the plan folder
  (the same reasoning as backups).
- **Open in Calendar** uses `openFile` from `src/lib/tauri/opener.ts`; its capability allows
  `**/attachments/*` today and gains `**/*.ics`.
- **Browser shim:** `plugin:dialog|save` with this title returns a path in a `calendar` folder of
  the fake filesystem; the existing `write_text_file` case stores it, so a smoke test can read the
  text back. `open_path` already throws "needs the desktop app", which the dialog shows.
- No browser download path: the desktop app is the product, and the shim covers testing.

## No new dependency

An `.ics` file is a few lines of text per event, and Groundwork writes only what it needs, so it's
written by hand in `src/features/calendar/icsText.ts`:

```
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Groundwork//Groundwork 0.14.0//EN
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:Groundwork – Oak Hollow
BEGIN:VEVENT
UID:action-3f2c…-start@sample-property.groundwork
DTSTAMP:20261112T190000Z
DTSTART:20260901T090000
DTEND:20260901T091500
SUMMARY:Start: Release the big oaks from the fir
DESCRIPTION:From your Groundwork plan\, Oak Hollow. Planned for Fall 2026.
TRANSP:TRANSPARENT
BEGIN:VALARM
ACTION:DISPLAY
DESCRIPTION:Start: Release the big oaks from the fir
TRIGGER:PT0M
END:VALARM
END:VEVENT
END:VCALENDAR
```

The rules that matter (RFC 5545): CRLF line endings; lines folded at 75 bytes (UTF-8, never inside a
character); `\`, `;`, `,` and newlines escaped in text; floating local times (no `Z`, no `TZID`);
`RRULE:FREQ=YEARLY` on repeating ones; `TRANSP:TRANSPARENT` so a reminder doesn't show the landowner
as busy. Rich text (action descriptions) is left out; upkeep text is plain already.

## How it's built

- `src/features/calendar/calendarEvents.ts`: one pure function from the plan and `now` to a list of
  events `{ uid, date, summary, description, yearly }`, using `timelineRules`/`reminderRules` for
  `latestVisit` (timeline) and `planStartYear` (reviews) for what counts, `planDateEnd` for when a
  date is over, and its own `startDay`/`dueDay` for the days (kept in the feature: nothing else
  needs them). `calendarSummary` gives the dialog's counts.
- `src/features/calendar/icsText.ts`: events to text (escaping, folding, dates), and
  `calendarFileName`.
- `src/features/calendar/useCalendarEvents.ts`: the open plan's events as of now.
- `src/features/calendar/AddToCalendar.tsx`: the button and its dialog, in the Timeline page's header.
- `src/lib/tauri/calendarFile.ts` + shim case + opener capability for `*.ics`.
- Nothing new is stored, so no schema change and no migration.
- Release: v0.14.0 (`npm run release -- minor`).

## Printing and sample content

- **Printing:** nothing. The file is for calendar apps; the timeline already prints.
- **Sample plan:** already enough. It has a start reminder (*Release the big oaks*), a fall retake,
  a fall upkeep reminder, dated actions in every precision, and a review, so `?sample` exports a
  realistic file. No new sample files.

## Testing

- **Unit** (`calendarEvents.test.ts`, `icsText.test.ts`, fixed `now`): each row of the season table,
  winter across the year (Winter 2026–27 → December 1, 2026 and February 1, 2027), a bare year, a
  day date; done, dropped, past and undated left out; in-progress loses its start; repeats get
  `RRULE`; every event is 09:00–09:15 floating time with a `PT0M` alert; the review starts the right
  January; `UID`s are the same on two runs and differ between
  two plans; escaping of `,;\` and newlines; folding of a long title with accented letters at the
  75-byte edge; CRLF throughout.
- **Hand check during the build:** import the sample file into Apple Calendar (9 a.m. alerts, winter
  dates, repeats), import it again to see whether events update or double, and a Google Calendar web import.
- **Smoke:** Timeline → *Add to calendar…* → *Save calendar file…*; read the saved text from the
  shim and check it has a `BEGIN:VCALENDAR` and the sample's start event; *Open in Calendar* shows
  the "needs the desktop app" message in a browser.

## Decisions

1. **What goes in.** *Settled, as proposed:* every upcoming date (actions' starts and due dates),
   the repeating reminders, and the annual review, in one file. *Turned down:* a file per item, or
   both a whole-plan file and per-row buttons; only what has *Remind me* set; checkboxes per kind.
2. **How a season becomes calendar events.** *Settled:* reminders, not all-day events: a 15-minute
   event at 9:00 a.m. local time with an alert at 9:00, on one day. The day: a start on the first
   day of its span; a due date on the first day of its span's last month (as proposed). *Turned
   down:* all-day events, one spanning the whole season, to-do items (`VTODO`, which Apple's
   Reminders and Google don't import from a file), and putting due dates on the season's first day.
3. **Where the button lives.** *Settled, as proposed:* Timeline page only, a short dialog, then
   *Open in Calendar*. *Turned down:* buttons on each item's page too; saving with only *Show in
   Finder*.
4. **Re-exporting.** *Settled, as proposed:* suggest a calendar of its own, replaced on each export,
   with stable `UID`s as well. *Turned down:* relying on `UID`s alone.
5. **Subscription feed.** Settled by the design rules: not offered (needs a server).
6. **Release.** v0.14.0, on its own (not asked; nothing else is waiting to ship with it).

## Not part of this

- A subscription feed or syncing back from the calendar.
- A choice of time of day (it's always 9 a.m.).
- Events for steps, photos already taken, or field notes.
- Reading anything from the user's calendar.
