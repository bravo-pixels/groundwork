# Annual review

**Status:** **built** 2026-11-06; decisions settled the same day, all as proposed. As built:
*Review <year>* offers the year just past if it's due, otherwise this year (a review can be done
any time, so the first one need not wait for January); the Overview line reads "Time to review
2026"; the focus list is headed *Focus for <next year>*; and the budget comparison shows only
when every finished project had a budget. A maintenance line shows *Made into an action* once an
action has the same title.

ROADMAP.md has this under v1.0 *Monitoring*: "Annual review (lightweight yearly checkpoint;
prompt a fuller plan update every five years)". Reminders by notification are v1.2. CLAUDE.md's
plan folder already names the file, `reviews.json`, and the noun, `AnnualReview`.

## What the course asks for

Very little, and all of it in **EM 9335**:

- p. 1: "Your plan can change. Review it once a year to schedule activities and chart your
  progress. Consider updating the plan every five years as your goals shift."
- p. 2, *A plan is a living document*: "Life happens, and circumstances may change. The plan is
  meant to be used and updated as needed, not sit on a shelf gathering dust." "Review your plan
  once a year to schedule activities and update your progress. Consider updating the plan at
  least every five years to reflect new goals or objectives." And: put it in a three-ring binder.
- p. 5, on goals: revisit your vision — "Some of your thinking may have changed due to what you
  have learned about your land."

**The template has no review page**, and nothing else in the course folder mentions one. So the
annual review is an app addition (like section photos), built from those three sentences: chart
progress, schedule the coming year, and every five years, a fuller update.

Earlier decisions point here: recurring upkeep goes in a monitoring visit's *maintenance needed*
"and comes up in the annual review" (docs/goals.md, step 1 Decision 5 and step 3 Decision 4).

## What it looks like

A new sidebar item, **Annual review** (`/review`), last — after Photos, where review sits in the
plan's cycle (plan → act → monitor → review). One page per year (`/review/2026`); `/review`
opens the current year's, or offers to start it.

### One year's review (`/review/:year`)

Four parts on one page, saved with one **Save review** button, as the action page is:

1. **The year at a glance** — gathered from the plan, nothing to type (Decision 3):
   - projects finished this year (record end date in the year), with cost — and the total
     against their budgets;
   - projects started this year, and those still in progress;
   - monitoring visits this year, by project;
   - photos taken this year, and photo points visited;
   - **Maintenance needed** — every *maintenance needed* line from this year's visits, each with
     its project, and **Make it an action** (Decision 4).
2. **Looking back** — *How did the year go?* (rich text). Prompt: what got done, what didn't and
   why, what surprised you.
   **What's changed?** (rich text) — on the land, in your life, in your circumstances.
3. **Your plan still fits?** — a short checklist, each with the section's last-saved date and a
   link: *Vision · Major goals and reality check · Priority actions · Resource assessments*. Tick
   each once you've looked it over (Decision 5).
4. **Looking ahead** — **Focus for <next year>**: the open actions (planned or in progress), each with
   its dates, ticked if you'll work on it in the coming year (Decision 6). Dates are changed on
   the action's page, linked from each row. Then **Notes for the year ahead** (rich text).

Above the four parts: the date reviewed (a plan date) and, when it's due, the **five-year update**
note (Decision 7).

### The review list (`/review`)

The years reviewed, newest first, each with its date and one line ("3 projects finished · 5
visits · vision updated"), and **Review <this year>** if there isn't one yet.

### Five-year update

The plan's age counts from its cover date (`property.cover.planDate`, p. 1), or failing that its
first review. When it's five years or more since then — or since the last review marked as a
full update — the review shows: "It's been five years since you made your plan. Consider a fuller
update: revisit your vision, redo your resource assessments, and set new goals." with links. A
review can be marked **This was a five-year update**, which restarts the count.

### Elsewhere

- **Overview** — a status row for *Annual review*, and from the start of a year with no review
  yet (and a plan at least a year old), a quiet line: "Time for your 2027 review" (Decision 8).
- **Action cards** — "In 2027's focus" on actions ticked for the current year.
- **Print** — Decision 9.

## Data

New file `properties/<id>/reviews.json`, additive (no existing file changes):

```jsonc
{
  "schemaVersion": 1,
  "reviews": [
    {
      "id": "…",
      "year": 2026,                                        // the year looked back on; one review per year
      "reviewedOn": { "year": 2027, "month": 1, "day": 12 }, // plan date, or null
      "lookingBack": "<p>…</p>",                           // How did the year go? — HTML
      "changes": "<p>…</p>",                               // What's changed? — HTML
      "checked": ["vision", "goals", "actions", "assessments"], // sections looked over
      "focusActionIds": ["…"],                             // actions for the year ahead
      "ahead": "<p>…</p>",                                 // Notes for the year ahead — HTML
      "fullUpdate": false,                                 // this was a five-year update
      "createdAt": "…", "updatedAt": "…"
    }
  ],
  "updatedAt": "…"
}
```

- *The year at a glance* is never stored — it's worked out from actions, monitoring and photos
  each time, so it stays right if a record is corrected later.
- Kept newest first. An action id whose action was deleted is ignored.

## Status rule (Overview and sidebar)

| Started when | Done when | Detail |
|---|---|---|
| any review | a review for last year or this year with *Looking back* written | "Last reviewed January 2027" / "2026 not reviewed yet" |

Before the plan is a year old, the row reads "First review due 2027" and counts as not started
without nagging.

## Sample plan

One review of 2026, the plan's first year (it began that fall), written in November: looking
back, what's changed, three sections looked over, two actions in focus for 2027, and the pump
house gutter's maintenance line still to promote.

## Decisions (settled 2026-11-06, all as proposed)

1. **Which year a review covers.** *Proposed:* the calendar year just past — a review done in
   January 2027 is "2026" — one per year, done any time. *Alternative:* the year it's done in, or
   twelve months back from the review date.
2. **Where it lives.** *Proposed:* its own sidebar item, last, with a page per year.
   *Alternative:* a part of the Overview page, without a history.
3. **The year at a glance.** *Proposed:* worked out each time, never stored. *Alternative:*
   frozen into the review when saved, so it reads as it was even if records change.
4. **Maintenance needed.** *Proposed:* listed with **Make it an action**, which makes an other
   project titled with that line. Nothing links back to the visit. *Alternative:* listed only.
5. **"Your plan still fits?"** *Proposed:* a checklist of sections looked over, with links — the
   editing happens in the sections themselves. *Alternative:* a written box per section
   ("What would you change in your vision?").
6. **Scheduling the year.** *Proposed:* tick the open actions you'll focus on; dates are changed
   on each action's page. *Alternatives:* edit start and target dates right in the review (it
   would then save actions.json too); or no focus list, notes only.
7. **Five-year update.** *Proposed:* counted from the cover date (else the first review), reset
   by a review marked as a full update; a note with links, never a lock or a wizard.
   *Alternative:* a separate guided "update your plan" flow.
8. **Reminding.** *Proposed:* a quiet line on Overview from the start of a year with no review
   (plan at least a year old); notifications wait for v1.2. *Alternative:* no reminder until
   v1.2.
9. **Printing.** *Proposed:* a print choice *Annual reviews*, ticked by default once there is one,
   after *Project monitoring*: each review on its own sheet, newest first, with the year at a
   glance. With none, nothing prints — the paper has no such page. *Alternative:* the latest
   review only.
10. **Keeping the plan's history.** The plan changes after a review (new goals, a revised
    vision). *Proposed:* no copies kept by the app; printing to PDF after a review is the
    snapshot, and the review's *What's changed* records why. *Alternative:* the review copies the
    plan's JSON files into `reviews/<year>/` as they stood.
11. **Release.** *Proposed:* v0.4.0 (`npm run release -- minor`), a new plan section.
