# Overview

The page Groundwork opens on: the plan at a glance, how far along each part is, and the
follow-up actions gathered so far. Decided and built 2026-10-07; covers the ROADMAP *Views* items
"Property dashboard" and "Sidebar … showing which parts are started or done".

Everything here is **worked out from the plan folder as it is** — no new saved data, no
migration.

## Where it lives

- **Opens on Overview.** The app's home address (`/`) shows it, replacing the old redirect to
  Vision (a leftover from the first build). It opens there every time; the *Continue* link
  (below) is the way back to where you were.
- **First in the sidebar**, as "Overview", above Property.

## The page, top to bottom

```
Madrone Hollow
38 acres · Jackson County · …
[the first map, full width]
38 acres · Jackson County · Sam and Alex Example · Fall 2026

Your vision
"In ten years Madrone Hollow is a working home place…"           Edit vision

Your plan                                           Continue: Pastures
  ● Property              done
  ● Map and zones         1 map, 5 zones
  ◐ Property description  3 of 4 parts
  ● Stewardship values    17 of 17 rated
  ● Vision                written
  ◐ Resource assessments  1 of 4 done
      ● Wildlife habitat    done
      ◐ Pastures            worksheets 70 of 72 · summary started
      …

Follow-up actions so far                                          11
  Wildlife habitat
    Fence the creek from the pasture and put in one hardened crossing
    …
  Pastures
    …
```

1. **Cover strip** — property name; acreage, county, owners and plan date (whatever is filled
   in, separated by "·"); and below them the first map on *Map and zones*, in that page's order, the full width of
   the column (a PDF map shows its chosen page; changed 2026-11-07 from a small thumbnail at the
   right, at the user's request). The thumbnail links to *Map and zones*. Nothing to show → the strip is just the
   name, with "Add your property details" linking to *Property*.
2. **Your vision** — the opening of the vision statement as plain text (about 300 characters,
   cut at a word, with "…"), and an *Edit vision* link. None yet → "No vision yet — write
   one" linking to *Vision*.
3. **Your plan** — every section in the paper plan's order, each with its status and a short
   detail, each a link. Chosen assessments are listed under *Resource assessments*.
   **Continue** links to the section saved most recently — among sections that have been
   started, so a section that only holds its empty default never counts.
4. **Major goals and priority actions to do** (built 2026-11-05, `docs/goals.md`) — the major
   goals; the priority actions planned or in progress, each with its status
   and dates; and how many assessment follow-ups aren't actions yet, linking to Priority actions.
   Before Goals and Priority actions were built, this part was **Follow-up actions so far** — every chosen assessment's potential follow-up actions,
   grouped by guideline in sidebar order, numbered as on each Summary, with the total. Each
   guideline's heading links to its Summary. None yet → "No follow-up actions yet — add them
   on each assessment's Summary." Once Goals and Priority actions are built, this part
   becomes the major goals and the priority actions due this season, with their status; the
   follow-ups not yet made into actions move to the Priority actions page, and Overview shows
   their count with a link (`docs/goals.md`).

No charts, percentages or overall progress bar (`docs/design-notes.md`: calm, unhurried).

## Status of each section

Three states: **not started** ○, **started** ◐, **done** ●. Shown on Overview and as a small
marker beside each section in the sidebar, with the state also in words for screen readers.
Rules — plain, visible and easy to adjust:

| Section | Started when | Done when | Detail shown |
|---|---|---|---|
| Property | always (the name comes from onboarding) | owner name, county and acreage are filled in | "done", or what's missing ("add county, acreage") |
| Map and zones | at least one map or zone | at least one map **and** at least one zone | "1 map, 5 zones" |
| Property description | any of its four parts has text | all four parts have text | "3 of 4 parts" |
| Stewardship values | any topic rated | every topic on the worksheet rated ("Undecided" counts) | "12 of 17 rated" |
| Vision | — | it has text | "written" / "not written yet" |
| Each assessment | anything answered or written in any step | every worksheet item answered (written answers included, as in the step's count) **and** the Summary has main findings or at least one follow-up action | "done", or "worksheets 70 of 72 · summary started" |
| Resource assessments | at least one guideline chosen | every chosen guideline done | "1 of 4 done", or "none chosen yet" |

"Has text" means visible text once formatting is stripped — an editor left with an empty
paragraph doesn't count. Fill-in tables (Soil's soil types) and the Review step count as
*started* but aren't required for *done*: the worksheet count and the Summary already
capture whether the work was done.

**Turning them off** (added 2026-12-05, at the user's request). Once the plan is filled in to the
person's satisfaction the markers matter less, so *Settings → Section progress* has **Show each
section's progress**, on by default. Off hides the markers in the sidebar and on Overview, and
Overview's *Continue: …* link; Overview's list of sections and their details stay. The help
topic's sample markers always show. A preference of this computer, like the theme
(`groundwork:show-progress`), so nothing in the plan changes.

## Building it

- `src/features/overview/`: the status rules as pure functions of the loaded plan, unit
  tested against the sample plan and empty plans; the page and its parts.
- The sidebar (`src/routes/AppShell.tsx`) uses the same status functions.
- Smoke test: `?sample` opens on Overview with the sample's cover details, statuses and
  follow-ups; *Continue* and the section links go to the right pages.
- Later sections (Goals, Priority actions, photo points, monitoring, annual review) each add
  a status rule here when they're built. Annual review's rule is in `docs/annual-review.md`;
  Overview also shows "Time to review <year>" once a year has passed without a review, and a
  field notes line (count and latest date) beside the photos line — no status rule: a journal is
  never done.
