# Plan template → app mapping

How every field of the 15-page **Land Steward Property Management Plan Template** (see
`docs/sources.md`) is incorporated into Groundwork: which screen shows it, which file in the
plan folder stores it, and under what field. ROADMAP.md says *what* gets built; this file says
*where it lives*. When a field's home changes, update this file in the same commit.

**Status:** ✅ built · 🟡 partly built · ⬜ not built

Page numbers are the template's. Paths are relative to `properties/<id>/` in the plan folder.

---

## p. 1 — Cover page

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Name | Property | `property.json` · `cover.ownerName` | ✅ |
| Address (mailing) | Property | `property.json` · `cover.mailingAddress` | ✅ |
| Email | Property | `property.json` · `cover.email` | ✅ |
| Date | Property | `property.json` · `cover.planDate` (a plan date — see *Dates*; blank until set) | ✅ |

The cover belongs to the property's plan, not the app install, so it lives with the property.
The printed plan (docs/printing.md) starts with it.

## p. 2 — Property information

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Property name | Property | `property.json` · `name` | ✅ |
| Address (physical location) | Property | `property.json` · `address` | ✅ |
| Legal description (township, range, section, tax lot) | Property | `property.json` · `legalDescription` | ✅ |
| Location (watershed, community) | Property | `property.json` · `location` | ✅ |
| Acreage — home site | Property | `property.json` · `acreageBreakdown.homeSite` | ✅ |
| Acreage — irrigated | Property | `property.json` · `acreageBreakdown.irrigated` | ✅ |
| Acreage — non-irrigated | Property | `property.json` · `acreageBreakdown.nonIrrigated` | ✅ |
| Acreage — forest or woodland | Property | `property.json` · `acreageBreakdown.forestWoodland` | ✅ |
| Acreage — oak habitats | Property | `property.json` · `acreageBreakdown.oakHabitats` | ✅ |
| Acreage — other | Property | `property.json` · `acreageBreakdown.other` | ✅ |
| Total acreage | Property | `property.json` · `acreage` (existing field, unchanged meaning) | ✅ |
| Zoning | Property | `property.json` · `zoning` | ✅ |
| Special assessment | Property | `property.json` · `specialAssessments` | ✅ |
| Fire protection district | Property | `property.json` · `fireProtectionDistrict` | ✅ |
| *(app addition)* acreage lines added up from zones | Property | `property.json` · `acreageFromZones` (`docs/zone-acreage.md`) | ✅ |
| *(not on template)* County | Property | `property.json` · `county` — kept; useful, and already collected | ✅ |
| *(not on template)* Notes | Property | `property.json` · `notes` — kept | ✅ |

Each acreage line is a number or `null` (not entered). The total is typed in, not calculated:
someone may know their total acreage but not the breakdown. When breakdown lines are filled
in and don't add up to the total, the Property screen shows a quiet note — never an error.

## p. 3 — Property map and management zones

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Property map (aerial photo or map) | Map and zones | `maps.json` · `maps[]` — `{ id, image, caption, page }`, any number, in the user's order; files in `maps/` (PNG, JPEG or PDF, judged by content, stored as they came, each upload under a new file name; `page` is the PDF page shown) | ✅ |
| Zone — management zone or unit | Map and zones | `zones.json` · `zones[].name` | ✅ |
| Zone — acres | Map and zones | `zones.json` · `zones[].acres` | ✅ |
| Zone — description, main uses, notes | Map and zones | `zones.json` · `zones[].description` | ✅ |
| *(app addition)* zone land type | Map and zones | `zones.json` · `zones[].landType` (`docs/zone-acreage.md`) | ✅ |
| *(app addition)* zone color | Map and zones | `zones.json` · `zones[].color` — added (additively) with the v1.1 map, once its palette is in `docs/design-notes.md` | ⬜ |

The template has room for one map, but students often gather several (different sources and
overlays), so a property can have any number. The printed plan shows them in order. There is one
zones list for the property, not one per map.

Zones are kept in the order the user arranges them, and each has a stable `id` so actions and
photo points can refer to it later.

## p. 4 — Property description (optional)

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Background and history | Description | `description.json` · `history` (HTML) | ✅ |
| Terrain and topography | Description | `description.json` · `terrain` (HTML) | ✅ |
| Current uses | Description | `description.json` · `currentUses` (HTML) | ✅ |
| Landscape context | Description | `description.json` · `landscapeContext` (HTML) | ✅ |

**Template error to correct:** the printed help text is shifted one box down. Use:

- *Background and history* — "This is what I know about the history of my property."
- *Terrain and topography* — the template has no prompt of its own; Groundwork's: "Describe
  the lay of the land: how steep it is and which way the slopes face, its elevation, how water
  drains across it, and any notable landforms such as ridges, draws or flats."
- *Current uses* — "Describe how you are currently using your property. Do you live on the
  property? If not, how often do you visit or work on it?" (printed under Terrain)
- *Landscape context* — the surrounding-landscape / Conservation Opportunity Area prompt
  (printed under Current uses). The deferral-program text printed under Landscape context is a
  copy of p. 2's special-assessment help and is dropped.

## p. 5 — Long-term vision

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Five-to-10-year vision | Vision | `vision.json` · `html` | ✅ |
| *(EM 9335 p. 8)* Worksheet 1 values | Stewardship values; summarized on Vision | `values.json` | ✅ |

## pp. 6–9 — Natural resource assessment summaries

One file per guideline the user has chosen: `assessments/<guideline>.json`, guideline ids
`forests`, `wildfire`, `wildlife`, `riparian`, `water`, `soils`, `pastures`, `economics`.

| Template field | Screen | File · field | Status |
|---|---|---|---|
| List your goals for this resource | Assessment | `assessments/<g>.json` · `summary.goals[]` (list items, each promotable to a major goal) | 🟡 |
| Summarize the main findings | Assessment | `assessments/<g>.json` · `summary.findings` (HTML, one box) | 🟡 |
| List potential follow-up actions | Assessment | `assessments/<g>.json` · `summary.followUps[]` (list items, each promotable to a priority action) — also the guideline's own "Results" page | 🟡 |
| *(soils only)* Major soil map units, Web Soil Survey | Assessment | `assessments/soils.json` · `summary.extra["soil-map-units"]` (HTML), with Worksheet 1's soil types shown alongside | ✅ |
| *(app addition)* date assessed | Assessment | `assessments/<g>.json` · `assessedOn` (plan date) | 🟡 |
| *(EM 9335)* the guideline's worksheets | Assessment | `assessments/<g>.json` · `answers` (by item id, each `{ value, note }`), `responses` (written questions by id — Economics' Personal resources) and `review` (concerns, overall condition, topics to investigate; Water systems' per-system ratings and actions in `review.systems`) — see `docs/assessments.md` | 🟡 |

Which guidelines apply: `groundwork.json` is plan-wide, so per-property choice lives in
`property.json` · `assessments` (list of guideline ids). A guideline's file is created the
first time something in it is saved.

🟡 = built, and in use for all eight guidelines — Forests (EM 9245), Wildfire (EM 9247), Wildlife (EM 9250), Streams (EM 9244), Pastures (EM 9303), Soil (EM 9304), Water Systems (EM 9243) and Economics (EM 9315). A goal or follow-up can be added to Goals or made an action, and shows that it was (`docs/goals.md`).

## p. 10 — Major goals and reality check

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Three to five major goals | Goals | `goals.json` · `goals[]` — `{ id, text, from[] }`; the template's optional sorting into categories is left out (2026-12-04; `categories` removed by migration, `docs/migrations.md`) | ✅ |
| Reality check | Goals | `goals.json` · `realityCheck` (HTML, one box with the template's questions as prompts) | ✅ |

## pp. 11–12 — Priority actions and priority action plan

One record per action in `actions.json` · `actions[]`; every action is a priority action. The
numbered list (p. 11) and the plan table (p. 12) show those planned or in progress; done ones are
the project record (p. 13). Until 2026-12-04 a `priority` flag split off "other projects"; the
`2026-12-action-priority` migration removed it (`docs/goals.md`, *One list of actions*).

| Template field | Screen | Field on the action | Status |
|---|---|---|---|
| Priority action/objective (p. 11 list, p. 12 col. 1) | Actions | `title` | ✅ |
| Project description — what will be done | Actions | `description` (HTML) | ✅ |
| *(EM 9335 sample)* numbered steps | Actions | `steps[]` — `{ id, text, done }` | ✅ |
| Start date | Actions | `startDate` (plan date) | ✅ |
| Target end date | Actions | `targetEndDate` (plan date) | ✅ |
| Who will do it | Actions | `who` | ✅ |
| Resources needed (funds, equipment, technical assistance) | Actions | `resources` (HTML) | ✅ |
| *(EM 9335 sample)* total budget | Actions | `budget` (number, dollars) | ✅ |
| *(app addition)* status | Actions | `status`: `planned` / `in-progress` / `done` / `dropped` | ✅ |
| *(app addition)* goals served | Actions | `goalIds[]` | ✅ |
| *(app addition)* where it came from | Actions | `sources[]` — e.g. `{ assessment: "riparian", followUpId }`; several follow-ups can share one action (`docs/goals.md`) | ✅ |
| *(app addition)* zones | Actions | `zoneIds[]` — shown on each zone row | ✅ |

## p. 13 — Project record

Not a separate list: it is every action whose `status` is `done`, newest first, shown as the template's table — on its own Project record page, and printed (`docs/goals.md`, step 2).

| Template field | Screen | Field on the action | Status |
|---|---|---|---|
| Project | Project record | `title` | ✅ |
| Start/end date | Project record | `startDate` (corrected if work began on another date) and `completion.endDate`, *Finished*, filled in when the action is marked Done (`docs/goals.md`, *A shorter record on each action*) | ✅ |
| Cost | Project record | `completion.cost` (number, dollars) | ✅ |
| Notes | Project record | `completion.notes` (plain text with line breaks — `docs/goals.md`, step 2) | ✅ |

## p. 14 — Project photo monitoring

| Template field | Screen | File · field | Status |
|---|---|---|---|
| Action or project monitored | Action's monitoring tab | photo sidecar · `places` includes `action:<id>` | ✅ |
| Before photo + date taken | Action's monitoring tab | a file in `photos/` + its sidecar · `{ places: ["action:<id>"], role: "before", takenOn }` (`takenOn` is a plan date) | ✅ |
| After photo + date | Action's monitoring tab | same, `role: "after"` | ✅ |
| Notes | Action's monitoring tab | `actions.json` · `monitoring.photoNotes` | ✅ |

Photos tied to a fixed **photo point** (EM 9335's stake-and-repeat method) list
`point:<id>` in the sidecar's `places`, instead of or as well as the action; photo points live
in `photo-points.json`. Photos, photo points, and photos in other sections are designed in
`docs/photos.md`.

## p. 15 — Project monitoring information sheet

| Template field | Screen | Field on the action | Status |
|---|---|---|---|
| Action or project monitored | Action's monitoring tab | (the action itself) | ✅ |
| Date completed | Action's monitoring tab | `completion.endDate` (same field as the project record) | ✅ |
| Notes | Action's monitoring tab | `monitoring.notes` (plain text) | ✅ |
| Date monitored | Action's monitoring tab | `monitoring.log[].date` (plan date) | ✅ |
| Notes — how are things looking? | Action's monitoring tab | `monitoring.log[].notes` | ✅ |
| Follow-up actions — maintenance needed? | Action's monitoring tab | `monitoring.log[].followUp` | ✅ |

---

## Decisions

Settled 2026-09-30.

### Changing `property.json`: additive fields are not migrations

Pages 1 and 2 add fields to an existing file, so there are `property.json` files
(schemaVersion 1) without them. Every new field above is **additive**: it has an empty default
(`""` or `null`), and no existing field is renamed, removed, retyped, or changes meaning
(`acreage` stays the total). Old files load with the new fields blank, and `schemaVersion`
stays 1. The general rule is in CLAUDE.md under *Conventions*.

### The property description gets its own file

`description.json`, like `vision.json` and `values.json` — each rich-text section saves on
its own and `property.json` stays small. CLAUDE.md's data-model layout is updated to match.

### Dates

Plans are written in seasons as often as days ("Fall 2016", in EM 9335's sample action plan).
Every **plan date** — cover date, date assessed, action start/target/completion, date
monitored — is a year plus an optional finer part:

```jsonc
{ "year": 2026 }                          // 2026
{ "year": 2026, "season": "fall" }        // Fall 2026
{ "year": 2027, "season": "winter" }      // Winter 2026–27
{ "year": 2026, "month": 10 }             // October 2026
{ "year": 2026, "month": 10, "day": 15 }  // October 15, 2026
```

`season` is one of `winter` / `spring` / `summer` / `fall`; a date has a season *or* a month,
not both. For sorting (timeline view), a date sorts at the start of the span it names: a bare year at
January 1; winter, spring, summer, fall at January 1, March 1, June 1, September 1 of that
year; a month at its first day. Winter runs December to February, so a stored
`{ "year": 2027, "season": "winter" }` is the winter that ends in 2027, and the app writes it with
both years, *Winter 2026–27* (`docs/timeline.md`).
Photo `takenOn` dates are plan dates too, so a historical photo can be dated "1952"; a
camera's recorded date fills in the exact day (`docs/photos.md`).

### Acreage total is typed in

See p. 2 above.
