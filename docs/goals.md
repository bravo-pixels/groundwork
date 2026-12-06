# Goals and priority actions

**Status:** all three steps **built** 2026-11-05 — goals and planned actions (pp. 10–12), the
project record (p. 13) and monitoring (pp. 14–15). Decisions settled the same day, each as proposed (see *Decisions*).

As built: Overview lists the priority actions still to do (planned or in progress), all of them,
rather than only this season's — the paper asks for one to five, so the list stays short. A
follow-up made into an action becomes a priority action; the action page can change that.
Deleting a goal or a zone leaves its id on actions, where it's ignored.

ROADMAP.md has this under v1.0 *Your plan* (major goals, reality check, priority actions as one
record that goes planned → done → monitored) and *Resource assessments* (promote an assessment's
goal or follow-up). Field-level mapping to the template is in `docs/plan-template-mapping.md`,
pp. 10–15. This file says how the pieces fit together and with the sections already built.

## What the course asks for

**EM 9335** (pp. 2, 5–6):

- *Major goals* — "Once you have completed all of your resource assessments", revisit your
  vision, review the goals on each assessment summary, and "identify three to five major goals
  that support your vision". They may come from the assessments "or be more general". Optionally
  sort them into three categories: quality of life, natural resources, production/economic
  ("The choice is yours. They are your goals."). Sample goals are tagged with one or two
  categories. *The app leaves the sorting out (decided 2026-12-04): the toggles were only ever
  shown back as a label, nothing grouped or counted by them, so the prompt stops at "Which of
  these are most important to you?". The field came out of `goals.json` the same day, through the first
  migration (`docs/migrations.md`), which names each goal that loses a category before it goes.*
- *Reality check* — five questions: time and money; knowledge and equipment; regulatory, legal
  or technical constraints; partners and family in agreement; does the vision fit the land.
  "In many cases Land Stewards have found that they have needed to modify their initial vision."
- *Priority actions (objectives)* — "concrete steps that will help you achieve your goals …
  specific, measurable, time-bound and realistic". List one to five. "Goals are broad statements
  of purpose and intent." You may have many objectives for each goal (p. 2).
- *Action plan and timeline* — for each priority action: what will be done, start and completion
  date, who will do the work, resources needed. The sample action plan has a measurable target
  inside the description ("Goal: 30-foot buffer, ¼ acre to plant in total"), six numbered steps
  (the last: "Monitor with before and after photos"), seasons for dates ("Fall 2016"), a list of
  resources and a total budget.
- p. 2's example action is recurring: "Winter 2021 pull all plants. Revisit site every spring
  and pull new seedlings."
- *Monitoring* — repeat photos (already built, `docs/photos.md`), or notes on the template's
  monitoring sheet.
- The plan is a living document: review it once a year, update it every five years.

**The template** (pp. 10–15): Major goals + Reality check (p. 10); Priority actions/objectives,
five numbered lines (p. 11); Priority action plan table (p. 12); Project record table (p. 13);
Project photo monitoring, one action's before/after pair (p. 14); Project monitoring information
sheet (p. 15).

**The course's filled-in example** (`Property Management Plan Goals and Priority Actions - ex.pdf`,
course folder root — evidence of use, not data): six major goals (one more than the paper
suggests), several naming management zones ("establish trees for a mixed oak woodland in zones
1A, 1B, 1C"); four priority actions, each a short title with indented sub-points ("Restore oak
woodland zones — oak release"); the reality check left blank.

## What it looks like

### Sidebar

Under the plan's own order, after Resource assessments and before Photos:

```
Overview
Property · Map and zones · Property description · Stewardship values · Vision
Resource assessments
  …chosen guidelines…
Goals                       ← p. 10
Priority actions            ← pp. 11–15 (each action's plan, record and monitoring)
Photos
```

The project record (p. 13) was a view on the Priority actions page until 2026-12-04; it is now its own page under *Your plan* (*One list of actions*, below).

### Goals page (`/goals`)

1. **Your vision**, shown read-only at the top, with an *Edit vision* link — "Revisit your vision".
2. **Major goals** — a list like the assessment Summary's (`ListEditor`: numbered, drag and arrows
   to reorder). Under the list, **Goals from your assessments**: every chosen
   guideline's summary goals, grouped by guideline, each with **Add as a major goal** — the same
   suggestions pattern as everywhere else (your list first, suggestions only for what isn't in it).
   EM 9335's sample goals are shown as examples to add, as Economics' example goals are.
3. **Reality check** — one rich-text box, with the five questions listed above it as prompts.
4. **Save goals**.

### Priority actions page (`/actions`)

*Changed 2026-12-04 — see* One list of actions *at the end: no other projects, the numbered list
holds only actions planned or in progress, and the project record has its own page.*

- **Priority actions** — the ordered list of actions marked priority, each a card: title, status,
  dates, the goals it serves. *Add a priority action*. Order is priority (p. 11's numbering).
- **Other projects** — actions not marked priority (ad-hoc projects, things promoted later).
- **Follow-ups from your assessments** — every chosen guideline's follow-up actions not yet
  promoted, grouped by guideline, each with **Make it an action** or **Add to an existing action**
  (Decision 2). Overview shows only their count, linking here (Decision 7).
- **Project record** — a table of done actions: project, actual start/end, cost, notes (p. 13).

### One action (`/actions/:id`)

Three parts on one page, in the record's order:

- **Plan** (p. 12) — title; project description (rich text); steps (a checkable list, reorderable);
  start date and target end date (plan dates); who will do it; resources needed (rich text);
  budget (dollars); goals it serves (pick from the major goals); zones (pick from zones.json);
  priority (on/off); status.
- **Record** (p. 13) — actual start and end dates, cost, notes. Filled when it's done.
- **Monitoring** (pp. 14–15) — before/after photos (`SectionPhotos` with the action's place and
  the before/after role), photo notes, monitoring notes, and the log: date monitored, how things
  look, maintenance needed.
- **Where it came from** — the follow-ups it was promoted from, each linking to its Summary.

## Data

New files, both additive (CLAUDE.md layout already lists them):

```jsonc
// properties/<id>/goals.json
{
  "schemaVersion": 1,
  "goals": [
    { "id": "…", "text": "Reduce fuels in the oak woodland zones",
      "from": ["assessment:wildfire:<goal-item-id>"] }
  ],
  "realityCheck": "<p>…</p>",
  "updatedAt": "…"
}

// properties/<id>/actions.json
{
  "schemaVersion": 1,
  "actions": [
    {
      "id": "…",
      "title": "Establish streamside buffer of trees and shrubs along creek",
      "priority": true,
      "status": "planned",            // planned · in-progress · done · dropped
      "description": "<p>…</p>",
      "steps": [ { "id": "…", "text": "Order trees from nursery", "done": false } ],
      "startDate": { "year": 2026, "season": "fall" },
      "targetEndDate": { "year": 2027, "season": "spring" },
      "who": "Me, assisted by family",
      "resources": "<ul><li>100 trees</li>…</ul>",
      "budget": 750,
      "goalIds": ["…"],
      "zoneIds": ["…"],
      "sources": [ { "assessment": "riparian", "followUpId": "…" } ],
      "completion": { "startDate": null, "endDate": null, "cost": null, "notes": "" },
      "monitoring": { "photoNotes": "", "notes": "", "log": [ { "id": "…", "date": {…}, "notes": "", "followUp": "" } ] },
      "createdAt": "…", "updatedAt": "…"
    }
  ],
  "updatedAt": "…"
}
```

- Array order is priority order (p. 11's numbering) — priority actions first, in the user's order.
- Photos join an action through their sidecar: `places` includes `action:<id>`, `role` is
  `before`/`after` for the p. 14 pair (both fields already in the photo schema, unused until now).
- No assessment file changes shape. A promoted follow-up stays as it is; its status is looked up
  from whichever action lists it in `sources`.

## How it joins the rest of the plan

| Section | What Goals and Priority actions take from it | What they give back |
|---|---|---|
| Vision | Shown on the Goals page to revisit | — |
| Assessment summaries — goals | Offered as major goals (*Add as a major goal*) | The goal line shows "Major goal" once added |
| Assessment summaries — follow-ups | Offered as actions (*Make it an action*) | The follow-up shows its action's status (planned, in progress, done) — completion is never ticked on the follow-up (decided 2026-10-07) |
| Zones | Picked on an action (not on goals — Decision 6) | Each zone row lists the actions in it |
| Photos and photo points | `action:<id>` place; before/after role | The action's monitoring shows its photos; a photo point can name the action it watches |
| Overview | — | Major goals and this season's priority actions with status replace the follow-up roundup (decided); status rules for Goals and Priority actions in `progress.ts` |
| Print | — | p. 10 goals + reality check; p. 11 list; p. 12 action plan table; p. 13 project record; p. 14 each action's photo pair; p. 15 monitoring sheet; blank sheets with writing lines where empty |
| Sample plan | — | Major goals, a reality check, priority actions in each stage (planned, in progress, done and monitored, dropped), promoted follow-ups |
| Later: Contacts | "Who will do it" is text until then | Link a contact |
| Later: Annual review, timeline | — | Actions due and done this year; plan dates already sort (mapping *Dates*) |

### Status rules (Overview and sidebar)

| Section | Started when | Done when | Detail |
|---|---|---|---|
| Goals | a goal or reality-check text | at least three major goals **and** reality check has text | "4 goals · reality check written" |
| Priority actions | any action | at least one priority action, each with a description, start and target date | "3 priority actions · 1 done" |

## Build order

Three steps, each released on its own (Decision 8); the first is v0.3.0 (`npm run release -- minor`).

1. **Goals and planned actions** (pp. 10–12): goals.json and actions.json, both pages, promote
   from assessments, status shown on follow-ups, zones on actions, Overview change, status rules,
   print pp. 10–12, sample content, smoke test.
2. **Done** (p. 13): completion fields, the project record view and its print part — designed in
   *Step 2* below; released as v0.3.1.
3. **Monitored** (pp. 14–15): photos on actions, the monitoring log, print pp. 14–15.

## Decisions

Settled 2026-11-05, each as proposed.

1. **Copy or link when promoting.** *Proposed:* copy the text into the new goal or action, and
   remember where it came from (`from` / `sources`). Editing either side later doesn't change the
   other, as the suggestions work today. *Alternative:* a live link, so the follow-up's wording
   always shows the action's title.
2. **One action from several follow-ups.** Invasive removal can be a follow-up in Wildlife,
   Streams and Pastures at once. *Proposed:* `sources` is a list; promoting a second follow-up
   offers "Add to an existing action", and each follow-up then shows that action's status.
   *Alternative:* one follow-up per action (`source`, as the mapping has it now).
3. **3–5 goals, 1–5 priority actions.** *Proposed:* a gentle note past the paper's number ("The
   plan suggests three to five — keep the ones that matter most"), never a limit — the course's
   own example has six goals. *Alternative:* a hard limit.
4. **Measurable target.** *Proposed:* no field of its own; it goes in the description, as the
   sample does, and the action form shows the SMART hint. *Alternative:* a "How you'll know it's
   done" field, printed under the description.
5. **Recurring work** ("revisit every spring and pull seedlings"). *Proposed:* no repeat
   schedule; the action is done when the project is, and ongoing upkeep goes in its monitoring
   log's "maintenance needed" and comes up in the annual review. *Alternative:* an "ongoing"
   status for actions that never finish.
6. **Zones.** *Proposed:* actions can name zones (`zoneIds`), shown on each zone row; goals don't
   (goals are broad). *Alternatives:* zones on goals too; or no zone link yet.
7. **Follow-ups not yet promoted.** Overview is to switch to goals and priority actions.
   *Proposed:* the unpromoted follow-ups move to the Priority actions page ("Follow-ups from your
   assessments"), and Overview shows just a count with a link. *Alternative:* Overview keeps the
   full follow-up list below goals and actions.
8. **Build order.** *Proposed:* the three steps above, each released on its own. *Alternative:*
   all of it in one release.

## Step 2: the project record (p. 13)

**Status:** **built** 2026-11-05. Decisions settled the same day — all as proposed except the
order (Decision 6: newest first).

Template p. 13: "Keep track of your completed projects with this form" — one table, **Project ·
Start/end date · Cost · Notes**, five tall rows. EM 9335 names a "project record" among a plan's
parts and says no more.

### What it looks like

- **The action page** gets a second part, **Record**, under the plan: actual start date, actual
  end date (plan dates), cost (dollars) and notes. The planned dates and budget show beside them
  for comparison ("Planned: Fall 2026 – Spring 2027 · budget $3,200"). It can be filled in at any
  status.
- **The Priority actions page** ends with **Project record** — the template's table, one row per
  done action (Decision 1), newest first (Decision 6), each title linking to its page — and **Record a finished project**.
- Assessment follow-ups already show "· done" once their action is done; Overview already lists
  only actions still to do. Neither changes.

### Data

Additive: each action gains `completion`, defaulting to empty, so every `actions.json` written
by v0.3.0 loads unchanged (no migration, `schemaVersion` stays 1).

```jsonc
"completion": {
  "startDate": { "year": 2026, "season": "summer" },   // actual; null if not entered
  "endDate": { "year": 2026, "month": 9 },             // actual; null if not entered
  "cost": 95,                                          // dollars; null if not entered
  "notes": "Lab found no bacteria; nitrate low. Retest in 2027."
}
```

### Print

p. 13 as its own sheet: the table with the record's rows; with none, five blank rows to write
in, as on paper.

### Sample plan

The done well test gets its record (actual dates, cost, notes), and one finished project that was
never planned is added, so the table has two rows.

### Decisions (settled 2026-11-05)

1. **Which actions are in the record.** *Proposed:* actions whose status is **Done** — priority
   actions and other projects alike. A **Dropped** action stays in its list, marked dropped.
   *Alternative:* dropped actions in the record too, marked "dropped", so it shows everything tried.
2. **A project that was never planned.** *Proposed:* **Record a finished project** under the
   table makes an other project already marked done, and opens its page. *Alternative:* none —
   add it as a project, then mark it done.
3. **Actual dates when it's done.** *Proposed:* blank, with a **Use planned dates** button beside
   them, so a plan that slipped isn't recorded as kept. *Alternative:* filled in from the planned
   dates, to correct if they changed.
4. **Status and end date.** *Proposed:* independent — the status is what says it's done; the
   record can be filled in at any status. *Alternative:* entering an actual end date marks the
   action done.
5. **Notes.** *Proposed:* plain text with line breaks — it sits in a narrow table column on paper.
   *Alternative:* rich text, as the mapping first had it.
6. **Order.** *Settled:* by actual end date, **newest first**; rows with no end date last, in plan
   order. *(Proposed was oldest first, to read as a history.)*
7. **Printing.** *Proposed:* its own print choice, *Project record*, ticked by default, after
   *Priority actions*. *Alternative:* part of the *Priority actions* choice.
8. **Release.** *Proposed:* v0.3.1 once built (`npm run release`).

## Step 3: monitoring (pp. 14–15)

**Status:** **built** 2026-11-05; decisions settled the same day, all as proposed. As built,
marking a photo Before (or After) takes that mark off the action's other photos, so there is one
of each; visits are dated today when added, to the day.

### What the course asks for

- **Template p. 14, *Project photo monitoring*** — one action: "Action or project to be
  monitored", date the "before" photo was taken, date of the "after" photo, one line of notes, and
  two large frames, BEFORE and AFTER.
- **Template p. 15, *Project monitoring information sheet*** — the action, date completed, notes,
  then a table: **Date monitored · Notes** ("How are things looking? Record the progress.") **·
  Follow-up actions** ("Any maintenance needed?").
- **EM 9335 p. 6** — "Take a photo at the start of your project, at the end, and repeat photos
  from the same location over time." Tips: a stake where you stand, a landmark in frame, repeat
  at the same time of year. If photos aren't an option, keep notes, or walk the land "with a
  clipboard and a copy of the project monitoring sheet". The sample action plan's last step is
  "Monitor with before and after photos" (p. 2).

Photos and photo points (stake, landmark, facing, *Then and now*) are already built
(`docs/photos.md`). This step joins them to actions and adds the p. 15 log.

### What it looks like

The action page (`/actions/:id`) gets its third part, **Monitoring**, under Record, shown at
every status (the before photo is taken before the work starts):

1. **Before and after** — the p. 14 pair side by side, each with its date ("Before · Fall 2026").
   With one photo, the other frame says what to add ("Take the after photo when the work is
   done"). Under the pair, **Photo notes** (p. 14's notes line).
2. **Photos** — every photo of this action (`SectionPhotos`, place `action:<id>`), oldest first,
   with *Add photos* / *Choose from your photos*. Each can be marked **Before** or **After**
   (Decision 1).
3. **Photo points** — the points this action is watched from (Decision 2), each a small card
   with its *Then and now* and a link to the point; *Watch from a photo point…* to pick one, or
   *New photo point* to make one (`docs/photos.md`, *The action page*).
4. **Monitoring log** (p. 15) — **Notes** (the sheet's notes line), then the table, newest first
   (Decision 3): date monitored (plan date), how things are looking, maintenance needed. *Add a
   visit* adds a row dated today, ready to fill in; each row can be edited or removed.
   "Date completed" isn't asked again — it shows the record's actual end date.

Elsewhere:

- **Action cards** and the **project record** show the last visit: "Done · last monitored Spring
  2027" (Decision 5).
- **A photo point's page** lists the actions watched from it, linking to each.
- **Overview's** Priority actions detail adds a count: "3 priority actions · 1 done · 1
  monitored". The status rules don't change.

### Data

Additive: each action gains `monitoring`, defaulting to empty, so every `actions.json` written by
v0.3.0 and v0.3.1 loads unchanged (no migration, `schemaVersion` stays 1).

```jsonc
"monitoring": {
  "photoNotes": "Taken from the culvert, facing upstream.",   // p. 14 notes — plain text
  "notes": "Planted 120 trees and shrubs, caged.",           // p. 15 notes — plain text
  "pointIds": ["point-creek"],                               // photo points it's watched from
  "log": [
    { "id": "…", "date": { "year": 2027, "season": "spring" },
      "notes": "Most willows leafed out; six cages knocked over.",
      "followUp": "Re-stake cages; replant 4 dead red-osier." }
  ]
}
```

- The photos themselves join through their sidecars, as `docs/photos.md` planned: `places`
  includes `action:<id>`, and `role` is `"before"`, `"after"` or `null`. A photo's role is the
  photo's, not the place's — a photo used for two actions is the before (or after) of both; in
  practice photos rarely serve two actions.
- **The pair shown:** the photo marked *before* (the earliest, if several) and the photo marked
  *after* (the latest, if several); where none is marked, the earliest and the latest of the
  action's photos. With one photo it is the before.
- Removing a photo point leaves its id in `pointIds`, ignored (as with zones). Taking a photo
  out of an action clears nothing else.
- The plan's `MonitoringNote` noun (CLAUDE.md) is the log row. General monitoring notes not tied
  to an action (ROADMAP *Monitoring*) are a later, separate piece.

### Print

A print choice of its own, **Project monitoring**, ticked by default, after *Project record*
(Decision 6). For each action that is in progress, done, or has any monitoring (photos, notes,
points, log): its p. 14 sheet (the pair large, dates, photo notes; empty frames to paste photos
into when it has none) and its p. 15 sheet (the log table, with blank rows below the entries to
write the next visits in). With no such actions, one blank p. 14 and one blank p. 15, as on paper.

### Sample plan

The done pump-roof project gets a before and after photo, photo notes and two visits; the
in-progress creek fencing gets the creek's 2023 photo as its before and is watched from the
Creek crossing point. Two drawn photos are added, so the pair prints.

### Decisions (settled 2026-11-05, all as proposed)

1. **Marking before and after.** *Proposed:* the photo sidecar's `role` (already in the schema),
   set with **Before / After** on each of the action's photos; unmarked, the earliest and latest
   are the pair. *Alternative:* the pair stored on the action (`monitoring.pair: {before,
   after}`), like a photo point's `compare` — exact per action, but the sidecar no longer says
   which it is.
2. **Photo points and actions.** *Proposed:* an action names the points it's watched from
   (`monitoring.pointIds`); their *Then and now* shows on the action, and the point lists the
   action. *Alternatives:* the link on the point instead (`actionIds` in photo-points.json); or no
   link — add the point's photos to the action as well.
3. **Log order.** *Proposed:* newest first on screen, matching the project record; **oldest first
   on paper**, so the printed sheet fills downward the way the blank rows below get written in.
   *Alternative:* newest first in both.
4. **Maintenance needed.** *Proposed:* plain text in the log row; it comes up again in the annual
   review when that's built (step 1's Decision 5). *Alternative:* a *Make it an action* button on
   each row, as on assessment follow-ups.
5. **"Monitored" as a status.** *Proposed:* no new status — an action stays *Done*, and cards show
   the last visit's date. *Alternative:* a fifth status, *Monitored*, set by the first visit.
6. **Printing.** *Proposed:* its own choice, *Project monitoring*, sheets for actions in progress,
   done or with monitoring. *Alternatives:* part of *Priority actions*; or sheets for every action.
7. **Notes.** *Proposed:* both notes (p. 14 and p. 15) and the log's two columns are plain text
   with line breaks, as the record's notes are. *Alternative:* p. 15's notes as rich text, as the
   mapping first had it.
8. **Release.** *Proposed:* v0.3.2 once built (`npm run release`).

## One list of actions, and the project record on its own page

**Status:** proposed 2026-12-04, from the maintainer's review: "Other projects" and the
*One of your priority actions* checkbox go; the project record gets its own page under *Your
plan*. All four decisions settled as proposed the same day. **Built** 2026-12-04, for v1.2. As
built:

- The Priority actions page says "Done actions move to your project record", linking to it.
  *Add to an action…* on a follow-up still offers every action, done and dropped included.
- Up and down move an action past its neighbour in the numbered list; done and dropped actions
  keep their places in `actions.json`. Dropped actions have no arrows.
- The sidebar marker is *done* once each listed action has a description and both dates, or,
  with nothing listed, once something is done; dropped alone leaves it *started*.
- *Print this section* on the Priority actions page prints pp. 11–12 and monitoring; the record
  prints from its own page.
- The sample plan's two other projects joined the end of the list; the undated barn gutters
  (kept undated for the timeline's *No dates yet*) leave its marker at *started*. A dropped
  action, *Build a pole barn for hay*, shows the *Dropped* list.

### Why

- **Other projects** is an app addition, not the course's. Its one job was keeping the numbered
  list to the template's one to five, and it costs a decision on every action ("is this a
  priority?"). On an action's own page the checkbox reads as stating the obvious.
- **The project record** is the template's p. 13, the plan's history. At the bottom of the
  Priority actions page it sinks lower each year under work still ahead. On its own page it reads
  as what it is: everything done on the land, whichever goals it served.
- **Done actions stay in the numbered list today**, as well as in the record. Over a few years
  the list fills with finished work, which is the clutter Other projects was half-meant to stop.

### What changes

1. **Every action is a priority action.** The `priority` field comes out of `actions.json`
   through a migration (`docs/migrations.md`): `2026-12-action-priority`. Actions that were
   other projects join the end of the list, in their order, with nothing else changed. The note
   names each one that moves ("“Clean the gutters” (planned) joins your priority actions"). A plan
   with no other projects still gets the note once, saying nothing moves.
2. **The Priority actions page** keeps its intro, the numbered list, *Add a priority action* and
   *Follow-ups from your assessments*. *Other projects* and *Project record* leave it.
3. **A Project record page** (`/project-record`), in the sidebar under *Your plan* after
   *Priority actions*: the template's intro, the table of done actions (newest first, each linking
   to its action) and *Record a finished project*, which makes an action already marked Done and
   opens its page. *Print this section* prints p. 13. No progress marker, like *Records*: it's
   never "done".
4. **Wording.** "Project" vs "action" goes everywhere it was chosen by the flag: the Summary
   step's label, photo places, an action page's intro and monitoring. Overview's line becomes
   "4 priority actions · 1 done · 1 monitored". The annual review's *turn this maintenance into an
   action* adds a plain action at the end of the list.

### Decisions

1. **Which actions the numbered list shows.** *Proposed:* **Planned and In progress** only,
   numbered among themselves; Done actions are on the Project record page; Dropped ones sit in a
   short *Dropped* list under the numbers, so one can be picked up again. The list then always
   holds the year's real one to five. Print p. 11 and p. 12 follow the same rule, and p. 13 has
   the done ones. *Alternative:* every action stays in the list, whatever its status, as today.
2. **Order of the former other projects.** *Proposed:* after the priority actions, in their own
   order. *Alternative:* by status, those in progress first.
3. **The sidebar marker on Priority actions.** *Proposed:* the same rule (done once each action
   has a description and both dates) over what the numbered list shows, Planned and In progress,
   or done when every action is Done. A former other project with no dates can then turn the
   marker back to *started*, which is fair: it's now on the list. *Alternative:* over every
   action, whatever its status, as today.
4. **Release.** *Proposed:* v1.2, with the goal categories migration.

## A shorter record on each action

**Status:** proposed 2026-12-04, from the maintainer's review: the *Record* section on an
action's page is more recording than the plan needs. All four decisions settled as proposed the
same day. **Built** 2026-12-04, for v1.2. As built:

- The three fields sit in a region named *For your project record*, with a line saying to change
  the start date if work began on another date than planned.
- Two migrations now change `actions.json`. Applying them runs every one a file needs before a
  single write (`src/lib/storage/migrate.ts`): writing in between would check the half-done file
  against the current schema, which drops `completion.startDate` before this migration reads it.
- The sample plan's well test now starts August 2026 and its pump house roof May 2026, their old
  actual start dates.

### Why

The *Record* section asks for an actual start date, an actual end date, a cost and notes, with
*Use planned dates* beside them. Taking each in turn:

- **Actual start date** has no work of its own. Once work starts, the planned start drives
  nothing (the timeline and reminders only look at work not yet done), so the person can simply
  correct *Start date*. Its one reader, the annual review's *Projects started*, can read
  *Start date* instead.
- **Actual end date** is needed: it orders the project record (p. 13), picks the annual review's
  *Projects finished*, and prints as p. 15's *Date completed*. But it needn't be typed, and it
  shouldn't overwrite *Target end date*, which the timeline uses for *Running late* while work
  is under way. A separate *Completed* checkbox would say what *Status → Done* already says.
- **Cost** and **notes** are two of p. 13's four columns, and cost is the annual review's *spent*
  total. They're only wanted once the work is done.

### What changes

1. **No *Record* section.** Choosing **Done** as the status shows, right below it: **Finished**
   (a plan date, filled in with this month the moment Done is chosen, and correctable),
   **Cost ($)** and **Notes**. Any other status shows none of them.
2. **The actual start date goes**, through a migration (`docs/migrations.md`):
   `2026-12-actual-start`. Where an action has one that differs from its *Start date*, it becomes
   the *Start date*, so the record keeps showing when the work really began; the note names each
   ("“Replace the pump house roof”: start date Spring 2026 becomes April 2026"). Either way
   `completion.startDate` comes off every action.
3. **The project record's *Start/end date*** column (screen and p. 13) shows *Start date* –
   *Finished*. **Year at a glance** *Projects started* lists actions in progress or done whose
   *Start date* is in that year.
4. *Use planned dates* and the "Planned: …" line go.

### Decisions

1. **What *Finished* fills in with.** *Proposed:* this month (`{ year, month }`), as the Overview
   and timeline speak in months and seasons. *Alternative:* today's date, to the day.
2. **Leaving Done.** *Proposed:* *Finished*, cost and notes are kept, only hidden, so choosing
   Done by mistake and back loses nothing; choosing Done again shows them as they were (*Finished*
   is filled in only when empty). Nothing reads them unless the action is Done. *Alternative:*
   cleared on leaving Done.
3. **Actions already Done with no actual end date.** *Proposed:* left empty — they stay at the
   bottom of the record, undated, as now, and the person can fill *Finished* in. *Alternative:*
   the migration fills it from *Target end date*, named in the note.
4. **Release.** *Proposed:* v1.2, with the other two migrations.
