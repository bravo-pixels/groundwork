# Timeline

**Status:** designed 2026-11-10; all decisions settled by 2026-11-11 (2 to 7 as proposed). **Built**
2026-11-11. As built: under each title, the status, how many steps are done, what's slipped
("Was due…", "Was to start…") and who's doing it; the season heading gives the date, with no date column; the review row
links to that year's review. Reminders are a
separate feature, designed next.

ROADMAP.md, v1.0 *Views*: "Timeline / calendar view of upcoming actions."

The question this answers is the one a landowner asks at the kitchen table: *what needs doing this
season, and what's coming?* The paper plan answers it only by reading each action plan in turn.

## Where it stands

- Actions hold a `startDate` and `targetEndDate`, and these are plan dates, which are usually
  **seasons** ("Fall 2026"), sometimes months, sometimes just a year, and rarely a day. Of the sample
  plan's dated actions, most are seasons.
- There are few of them: the paper asks for one to five priority actions.
- `planDateSortKey` already sorts plan dates (`docs/plan-template-mapping.md`, *Dates*), but nothing
  can yet say when a date's span *ends*, which working out "late" needs.
- The annual review already knows when it's due (`reviewDue`). Monitoring visits record maintenance
  needed, with no date.

So a day-by-day calendar would be mostly empty, with nowhere honest to put "Fall 2026".

## What it looks like

A page under *Your plan*, after *Priority actions*, listing the work season by season:

```
Timeline

Running late
  Clear the brush along the lane        In progress · was due Summer 2026

This season: Fall 2026
  Fence the creek through the pasture   In progress · 2 of 5 steps · Me, with Dale
  Annual review of 2025                 Due now

Winter 2026–27
  Release the big oaks from the fir

Spring 2027
  Clear a 5-foot noncombustible strip

Sometime in 2028
  Replace the culvert

No dates yet
  Add gutters on the barn               Add dates

Upkeep to keep in mind
  Replace the pump house roof           Clear fir needles out of the gutter each fall
```

The season heading is the row's date; there's no date column (Decision 1). Under the title, only
what's slipped is dated ("Was due…", "Was to start…"). Winter is written with both of its years,
everywhere in the app — *Winter 2026–27* — since people read *Winter 2027* as the one at the end of
2027. Each action links to its page, where its full dates are. Empty seasons don't
appear. If there's nothing at all: "No priority
actions with dates yet. Give one a start date and it will appear here."

## Where each action goes

One row per action, placed by what's next for it. Done and dropped actions don't appear; finished
work is in the project record.

| The action | Where it goes |
|---|---|
| Not done, and its target end has passed | *Running late* |
| In progress | This season, showing when it's due |
| Planned, its start has come or passed | This season. If passed, it says "was to start Summer 2026" |
| Planned, starts later | The season it starts |
| Planned, only a target end | The season it's due |
| No dates | *No dates yet* |

**Dates that aren't seasons:** a month or day goes in the season it falls in, and keeps showing its
own date ("due June 2027"). A bare year goes in *Sometime in 2028*, after that year's seasons.

**When a date has passed:** only once its whole span is over, so "Fall 2026" isn't late until
winter arrives, and "2026" isn't late until 2027.

**The seasons:** Spring is March to May, Summer June to August, Fall September to November. December
counts as the coming winter, so December 2026 is in the winter stored as `{ year: 2027, season:
"winter" }`, matching how `planDateSortKey` already places that winter at the start of 2027. It's
shown as *Winter 2026–27* (`formatPlanDate`), and the date picker's choice reads *Winter (Dec–Feb)*;
only the wording changed, not what's stored.

## Decisions

1. **The layout.** *Settled:* the season-by-season list, the season heading as each row's date. The
   list answers "what now?", suits dates written in seasons, and holds up at any text size. It was
   first built with a small five-season bar on each row; in use the bars read as progress bars, so
   on 2026-11-11 they were replaced with the span in words on the right ("Fall 2026 to Spring
   2027"), and that column was then dropped the same day as more than the list needs. Turned down earlier after
   seeing them drawn: full Gantt bars, season columns, and a month calendar, which has nowhere for a
   season.
2. **What's on it.** *Settled, as proposed:* actions, the annual review when it's due, and the maintenance noted
   on the latest monitoring visit of each action. *Alternative:* actions only.
3. **Repeat photos.** Photo points work best when retaken at the same time of year (`docs/photos.md`).
   *Settled:* no photo reminders here. The user asked instead about a "remind me" choice on tasks
   generally; that's its own feature, designed after the timeline ships (*Reminders* below).
4. **Past work.** *Settled, as proposed:* upcoming only, since the project record covers what's done.
   *Alternative:* a fold-away *Earlier* section.
5. **Printing.** *Settled, as proposed:* a print choice, unticked by default like References, and *Print this
   section* on the page. It's a working list and not part of the paper template. *Alternative:* no
   printing.
6. **Overview.** *Settled, as proposed:* a quiet "This season: 2 things" line linking here. *Alternative:* leave
   Overview as it is.
7. **Release.** *Settled, as proposed:* v0.11.0. Nothing new is stored, so no migration. *Alternative:* fold it
   in with the related-items panels.
8. **Editing.** *Settled:* read-only. The timeline only reads what's in the plan, and each row links
   to its action, where dates, steps and status are changed. One record, one place to edit it, so
   the two can't disagree. Ticking steps on the row could be added later if it's missed.

## Reminders (next, as their own feature)

*Now designed in `docs/reminders.md`, which settles how they're delivered; the notes below were the
starting point.*

A *Remind me* choice on things with a season: an action's start or target end, a photo point to
retake ("each fall"), an upkeep line. The questions:

- **Stored where:** in the plan, beside the thing it's about, so it travels with the plan. A new
  field with an empty default, so no migration.
- **When it's due:** when the season it names arrives, by the same season rules as the timeline.
- **How it shows:** in the app, a *Reminders* note at the top of Overview when something is due,
  and a mark on its timeline row. A system notification is possible only while Groundwork is open,
  or as a scheduled macOS notification; whether Tauri's notification plugin can schedule on the
  desktop is unchecked. Either needs the plugin, which is a new dependency and Rust.
- **Roadmap:** only annual review reminders are planned, for v1.2. This would widen that.

## How it's built

- `src/features/timeline/timelineRules.ts`: one pure function from actions, reviews and today's date
  to the groups, worked out each time and never stored. `now` is passed in, as `reviewRules` does.
- `planDateEnd` joins `planDate.ts`, beside `planDateSortKey`, plus a helper naming the season a date
  falls in.
- `/timeline` page and sidebar entry. No status marker, as with Photos and Field notes.
- `TimelinePrint`, and a print choice in `printSections.ts`.
- The sample plan's actions already cover in progress, planned, month-dated and undated; *Clear
  the brush along the lane* (in progress, due Summer 2026) is the one running late.

## Testing

Unit tests carry this one, with fixed dates: every row of the placement table; dates ending (the last
day of Fall 2026, the first of Winter 2026–27); December; bare years; done and dropped left out. Smoke:
the page against the sample plan, a row linking to its action, and printing.

## Not in this plan

- Dates on individual steps.
- Recurring tasks.
- Filtering by zone, goal or person, since the list is short.
- Reminders and notifications (ROADMAP v1.2).
- Exporting to a calendar app.
