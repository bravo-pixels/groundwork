# Resource assessments — design

How the eight Rural Resource Guidelines become the **Resource assessments** section of the app.
Written from the first guideline supplied, **EM 9250, *Wildlife Habitat: Nurturing a Diverse Mix
of Flora and Fauna*** (July 2020, 10 pp.). The structure is built to be shared by all eight;
each later guideline is checked against it when it arrives, and this file is updated.

Status: **built** for the shared engine and all eight guidelines — Forests (EM 9245), Wildfire (EM 9247), Wildlife (EM 9250), Streams (EM 9244), Pastures (EM 9303), Soil (EM 9304), Water Systems (EM 9243) and Economics (EM 9315), including the engine changes in *What later guidelines add*, *What Economics adds*, *What Forests adds*, *What Water Systems adds*, *What Streams adds* and *What Wildfire adds*. See *Decisions* at the end.

---

## What a guideline contains (EM 9250)

| Pages | Content | Shape |
|---|---|---|
| 1–5 | Reading: identify what you have and want; citizen science; water, food, shelter, space; wildlife-friendly fences; invasive species; the rules; video and reference links | Educational text |
| 2 | "3 easy steps": read the guide, do Worksheet 1, do Worksheet 2 | Instructions |
| 6 | **Worksheet 1: Resource assessment for wildlife habitat** — 5 sections, 33 checklist items, two of them "Other" write-ins | Each item: **Yes / No / Not sure / N/A** |
| 7 | Worksheet 1 review: prioritize areas of concern (5 lines); overall condition of your wildlife habitat; topics marked "not sure" to investigate (5 lines) | Lists + one rating: **Excellent / Good / Fair / Poor / Not sure** |
| 8–9 | **Worksheet 2: Management activity assessment for wildlife habitat** — 8 sections, 37 items; the water section has three sub-groups | Each item: **Ongoing / Completed / Need to do / Consider / N/A or not feasible** — except the last section, "Follow the rules", which uses **Yes / No / Not sure / N/A** |
| 10 | **Results**: "What are the most important potential follow-up actions?" (10 lines), drawing on Worksheet 1's concerns and healthy conditions and Worksheet 2's "Need to do" and "Consider" | List |

The plan template's summary page for this guideline (p. 7) then asks for three boxes:
goals for the resource, main findings, and potential follow-up actions.

### Things that shape the design

1. **Two answer scales, and a section can switch scales** (Worksheet 2's "Follow the rules").
   Scales belong to the section, not the worksheet.
2. **Not every "Yes" is good.** In Worksheet 1, "Problem areas of invasive/noxious/pest animal or
   plant species" and "Excess disturbance or contamination of water sources" are *concerns* when
   answered Yes. "Habitat types present" items are neither good nor bad — they describe the land.
   The app can only point out concerns and healthy conditions if each item says which way it
   reads.
3. **Many items ask you to list things**, not just tick a box ("List current native wildlife,
   including mammals, reptiles, amphibians, insects, plants, fungi"). The paper says "Use extra
   paper if necessary." Items need room for a note.
4. **The Results page *is* the template's follow-up box.** Page 10's list of follow-up actions and
   the plan's "List potential follow-up actions" are the same list — one list in the app, not two.
5. **Worksheet 1 review feeds the "main findings" box.** Prioritized concerns and overall
   condition are most of what a findings summary says.
6. **Some sub-items are questions** ("Rain garden?", "Puddling areas for butterflies?") under a
   heading that is not itself answerable ("Consider creating more water features."). Sub-group
   headings carry no answer.

---

## Proposed structure in the app

### Choosing guidelines

EM 9335: "Use any of the guideline topics that are relevant to your land." The Resource
assessments section starts with a short chooser — the eight guidelines, each with a one-line
description — and only chosen guidelines appear in the sidebar. The choice is stored in
`property.json` · `assessments` (list of guideline ids; additive field). Un-choosing a guideline
hides it; its saved answers are kept.

### One assessment page per guideline, in the guideline's own steps

```
Wildlife habitat                         (sidebar, under Resource assessments)
 ├─ About this guideline     what it covers, the "3 easy steps", link to the publication, its references
 ├─ Worksheet 1              resource assessment checklist
 ├─ Review                   concerns · overall condition · topics to investigate
 ├─ Worksheet 2              management activity checklist
 └─ Summary for your plan    goals · main findings · follow-up actions   ← template p. 7
```

Shown as steps along the top of one page, with progress ("18 of 33 answered"). Each step saves
on its own.

- **Worksheets** use the same table layout as the values worksheet: the item, one radio per
  answer column, a Clear link, and a **note** that opens under any item. Section headings and
  sub-group headings are rows without answers. "Other" rows have a write-in label.
- **Review** shows, ready to pick from: the items answered as concerns, and the items answered
  "Not sure". The user orders their prioritized concerns, sets overall condition, and turns
  not-sure items into topics to investigate.
- **Summary for your plan** has the template's three boxes:
  - *Goals for this resource* — a list. EM 9250's "Identify your goals" items (wildlife you'd
    like to attract, realistic expectations) are shown alongside as prompts.
  - *Main findings* — rich text, one box as on paper; the Review's concerns, healthy conditions
    and overall condition are shown alongside as a starting point.
  - *Potential follow-up actions* — a list (this is also EM 9250's Results page). Worksheet 2
    items marked "Need to do" or "Consider", and Review concerns, each have an **Add as a
    follow-up** button. Later, each follow-up can be promoted to a priority action (ROADMAP).
  - *Date assessed* — a plan date.

### Data

**Program canon** — `program-resources/assessments/<guideline>.json`, one per guideline,
transcribed from the publication and checked by the maintainer (see `docs/sources.md`):

```jsonc
{
  "schemaVersion": 1,
  "id": "wildlife",
  "publication": "EM 9250",
  "title": "Wildlife Habitat: Nurturing a Diverse Mix of Flora and Fauna",
  "published": "July 2020",
  "url": "https://catalog.extension.oregonstate.edu/em9250",
  "about": "…short summary, in Groundwork's words…",
  "worksheets": [
    {
      "id": "resource",
      "title": "Worksheet 1: Resource assessment for wildlife habitat",
      "instructions": "Use this checklist of characteristics to assess habitat conditions.",
      "sections": [
        {
          "id": "water-sources",
          "title": "Water sources",
          "scale": "yes-no",
          "items": [
            { "id": "year-round-water", "label": "Year-round natural, unpolluted water sources (…)", "reads": "good-if-yes" },
            { "id": "excess-disturbance", "label": "Excess disturbance or contamination of water sources (…)", "reads": "concern-if-yes" }
          ]
        }
      ]
    }
  ],
  "review": { "overallCondition": true },
  "references": [ { "title": "…", "url": "…" } ]
}
```

- Item ids are stable keys for answers; labels can be corrected freely (same rule as the values
  worksheet).
- `reads`: `good-if-yes`, `concern-if-yes`, or `describes` (no judgement). Only meaningful on the
  yes-no scale.
- Sub-groups: an item list can contain `{ "heading": "Maintain human-made water features." }`
  rows with no answer.
- Write-in rows: `{ "id": "habitat-other", "label": "Other", "writeIn": true }`.

**Answer scales** are defined in code, because answers are persisted and must be validated:

| Scale | Answers |
|---|---|
| `yes-no` | `yes`, `no`, `not-sure`, `na` |
| `practice` | `ongoing`, `completed`, `need-to-do`, `consider`, `na` |
| `condition` | `excellent`, `good`, `fair`, `poor`, `not-sure` (Review's overall condition) |

A later guideline that needs a new scale adds one (additive).

**The user's answers** — `properties/<id>/assessments/<guideline>.json` (the layout CLAUDE.md
already describes):

```jsonc
{
  "schemaVersion": 1,
  "guideline": "wildlife",
  "assessedOn": { "year": 2026, "season": "fall" },
  "answers": {
    "year-round-water": { "value": "yes", "note": "Spring-fed pond by the barn" },
    "habitat-other": { "value": "yes", "note": "", "writeIn": "Rock outcrops" }
  },
  "review": {
    "concerns": [ { "id": "…", "text": "Scotch broom spreading along the north fence" } ],
    "overallCondition": "fair",
    "investigate": [ { "id": "…", "text": "Which native bees use the meadow?" } ]
  },
  "summary": {
    "goals": [ { "id": "…", "text": "Attract more native pollinators" } ],
    "findings": "<p>…</p>",
    "followUps": [ { "id": "…", "text": "Build two brush piles at the woodland edge" } ]
  },
  "updatedAt": "…"
}
```

Answers are keyed by item id across both worksheets (ids are unique within a guideline). An
unanswered item has no entry — "not answered" stays distinct from "Not sure" and "N/A".

### The reading (pp. 1–5)

The publication's text is OSU's. The app shows a short summary written for Groundwork, the
"3 easy steps", a link to the publication in the OSU Extension catalog, and the guideline's
reference and video links — which also seed the *Program resources* list (ROADMAP).

---

## What later guidelines add (EM 9303, EM 9304)

Pastures and Soil follow the same pattern — About, Worksheet 1, Worksheet 2, Results — but differ
in ways the shared engine has to allow for. These are the changes, all **additive** (new optional
pieces with empty defaults), so saved Wildlife assessments load unchanged.

| Difference | Pastures (EM 9303) | Soil (EM 9304) | Engine change |
|---|---|---|---|
| Review questions | Healthy conditions *and* areas of concern, each listed; overall condition; topics to investigate | **No review page at all** | The canon's `review` says which questions it asks: `healthy`, `concerns` (with `prioritize`), `overallCondition`, `investigate` — any may be absent. A guideline with no `review` has **no Review step**; its Summary still shows the concerns and healthy conditions worked out from Worksheet 1. |
| Fill-in table | — | "Soil type": list each NRCS soil name and texture from the Web Soil Survey, as many as apply | A new section kind, `records`: repeatable entries with named fields (`name`, `texture`), each field with an example. Answers stored as `records[sectionId]`. |
| List after Worksheet 2 | — | "Review the 'need to do' and 'consider' columns. List management practices that would be beneficial to incorporate…" | **Folded into the Summary's follow-up actions** (decided 2026-10-05): the worksheet's `closingPrompt` is shown there, beside the "Need to do"/"Consider" practices already offered. No second list. |
| Extra summary box | — | Plan template: "Major soil map units from the Web Soil Survey. Include soil name, main uses, key limitations and productivity." | The canon's `summaryBoxes` adds boxes to the Summary step (rich text, stored in `summary.extra[boxId]`), shown with the Worksheet 1 soil types alongside. |
| Worksheet 1 items | Section titles are questions; almost every item is phrased as a problem (concern if "Yes") | "Evaluate soil quality. Are any of these concerns present?" — all concern if "Yes" | None — `reads` already handles it. |

Answer data gains `review.healthy` (list, default `[]`), `records` (default `{}`) and
`summary.extra` (default `{}`).

Where an answer reads opposite to an item's own wording — "Soil surface is crusted" answered
"No" is a healthy condition — the app shows the item with ": No" appended, so concerns and healthy
conditions read correctly wherever they're listed.

### Source notes

- The Pastures PDF and the "Dirty Secrets" Soil PDF in the course folder both print **EM 9250**
  on their covers — Wildlife's number. EM 9335 (p. 4) gives them as EM 9303 and EM 9304, and the
  other Soil file (`6SOILem9304.pdf`) prints EM 9304. The correct numbers are used.
- The two Soil files have identical worksheets; the "Dirty Secrets" copy credits a third author
  (Rhianna Simes) and is the one transcribed.
- The Pastures PDF's text layer is damaged (letters such as f, d and p are missing from many
  lines), so it was transcribed from the page images.

## What Economics adds (EM 9315)

*Economics and Enterprise: Financial Considerations of Rural Life* (June 2021, 11 pp.) is the
odd one out: it assesses the owner's goals and means, not a natural resource. Its paper has
**two steps**: read pp. 1–8, then fill in one worksheet (pp. 9–11) that ends in a "Summary"
list of follow-up actions. The plan template's Economics page has the usual three boxes.

| Pages | Content | Fits the engine? |
|---|---|---|
| 1–8 | Reading: zoning and special assessments, costs and ways to save, income from woodlands, farm and ranch enterprises, capital, succession and conservation easements, defining economic goals, references | About step, as usual |
| 8 | "Defining your economic goals": three goal questions and six **example goals** | **New:** `goalPrompts` (below) |
| 9 | **Values and vision** — four question groups (income source, level of return, quality of life, plans for the future), each with an "Other" | Yes — one yes-no section with heading rows |
| 10 | **Land characteristics and resources** (zoning, special assessment, regulations, other) and **Infrastructure** (two "list here" questions) | Yes — yes-no rows; the lists go in the row's note |
| 10 | **Natural resources** — "Review your assessments from the other … Guidelines. Are there any issues that pertain to your economic goals?", one row per resource | Yes, plus **new:** links to those assessments (below) |
| 10–11 | **Personal resources** — written questions with **no answer columns**, some with sub-points | **New:** `questions` section kind (below) |
| 11 | **Summary** — "the most important potential follow-up actions" (5 lines) | Yes — `results`, i.e. the Summary's follow-up actions |

No review page, so no Review step; and with one worksheet, its step is labelled "Worksheet",
not "Worksheet 1".

Engine changes, settled 2026-10-07 — all **additive**, so saved assessments load unchanged:

1. **Written questions** — a new section kind, `questions`. Each question is a text box; a
   question with sub-points (time and energy: *Currently · In five years · In 10 years*; where
   resources come from: *Personal · Family · Borrowing/financing*) has one box per sub-point,
   as the paper lays them out. Canon:
   `{ "kind": "questions", "id", "title", "questions": [{ "id", "label", "parts"?: [{ "id", "label" }] }] }`.
   Answers go in a new `responses` field on the assessment (`{ [questionOrPartId]: string }`,
   plain text, default `{}`); question and part ids share the guideline's id space. Each box
   counts toward the worksheet's progress ("12 of 40 answered").
2. **Links to other assessments** — an item row may name the guidelines it refers to
   (`"guidelines": ["water", "riparian"]`). Where the property has chosen one, the row shows a
   link to that assessment's Summary. Water/stream → Water systems and Streams; Forest →
   Forests; Wildfire → Home ignition zone; Wildlife, Pasture and Soil → their own.
3. **Goal prompts** — an optional `goalPrompts` on the guideline: `{ "questions": [...],
   "examples": [...] }`. The Summary shows the questions above "Goals for this resource" and
   each example with an **Add** button, as the follow-up suggestions already work. Any later
   guideline with example goals can use it.

4. **About-step time note** — an optional `about.time` replaces the usual "Plan on 30 minutes
   to an hour outside for each worksheet", which doesn't fit a worksheet done at a table.

Which way rows read: Values and vision rows describe the owner (`describes`). "Are there any
zoning or tax issues…" rows, "Do you need to perform maintenance or upgrades?" and the Natural
resources rows are concerns if "Yes"; "Do you have the necessary infrastructure…" is good if
"Yes". So the Summary's findings prompts list zoning, upkeep and resource issues as concerns.

## What Forests adds (EM 9245)

*Forests and Woodlands: Protecting an Ecosystem* (December 2019, 14 pp.) is back to the usual
shape — read, Worksheet 1, Review, Worksheet 2, Results — and fits the engine almost as it is.
Status: **built** 2026-10-19 — decisions below settled as proposed; transcription checked by the maintainer.

| Pages | Content | Fits the engine? |
|---|---|---|
| 1–8 | Reading: protect water quality, keep soils healthy, manage invasive weeds, reduce the threat of fire, promote tree and stand health, timber harvesting, reforestation, wildlife habitat, follow the rules (Forest Practices Act notification), references | About step, as usual |
| 2 | "3 easy steps" (Worksheet 1 p. 9, Worksheet 2 p. 12) | About step |
| 9 | **Worksheet 1**, describing the land: Species mix (5 types + "Other"), Aspect, Terrain, Access — yes-no | Yes — `describes` rows, "Other" as a write-in; Aspect changed, **Decision 4** |
| 9 | "List the main tree species", six numbered lines, inside Species mix | **Decision 2** |
| 9–10 | Worksheet 1, two bands: "Are any of the following potential **CONCERNS** present?" (7 topics, 18 rows) and "…**HEALTHY CONDITIONS** present?" (7 topics, 15 rows); the same topic headings (Soils, Roads/water quality, Streams, Invasive weeds, Wildfire risk, Tree health, Forest diversity/wildlife) repeat in each | Yes — one section per band, titled with its question; topics are heading rows; rows read `concern-if-yes` and `good-if-yes` |
| 11 | **Review**: concerns ("list the most important ones", 10 lines), healthy conditions ("the most significant ones", 10), topics marked "not sure" (10). **No overall condition.** | Yes — `concerns` (prioritized), `healthy`, `investigate` |
| 12–13 | **Worksheet 2**, 8 sections, 36 practices; columns **Already present · Completed · Need to do · Consider · Not applicable**. "Follow the rules" uses the same columns (Wildlife's switched to yes-no). | Columns differ — **Decision 1** |
| 14 | **Results**: the usual follow-up actions prompt | Yes — `results` |

No example goals are printed, so no `goalPrompts`. The plan template's Forests page has the usual
three boxes, so no `summaryBoxes`. Related guidelines it names: Streams and Riparian Areas
(EM 9244, by number) and "other publications in this series" for fire and wildlife.

### Decisions (settled 2026-10-19, each as proposed)

1. **Worksheet 2's columns.** Forests prints *Already present* and *Not applicable* where
   Wildlife and Pastures print *Ongoing* and *N/A or not feasible*. They mean the same thing
   (the practice is in place; it doesn't apply). *Proposed:* keep the `practice` scale and its
   saved values, and let a worksheet rename its columns — an optional
   `columnLabels: { "ongoing": "Already present", "na": "Not applicable" }` in the canon, used
   wherever the answer is shown. Additive; nothing saved changes. *Alternative:* a new scale
   `practice-present` with its own values — more code everywhere the practice scale is read
   (follow-up suggestions, progress), for no difference in meaning.
2. **Main tree species.** *Proposed:* a `records` section, "Main tree species", right after
   Species mix, with one field (species), as many entries as needed — the same kind as Soil's
   soil types. No engine change. *Alternative:* the Species mix section's note.
3. **"I can't currently access some parts of my property."** It sits above the concerns band,
   with the descriptive rows. *Proposed:* `describes`, as the paper places it. *Alternative:*
   `concern-if-yes`, so it is offered as a concern in the Review (access matters for fire and
   for management).

4. **Aspect (changed from the paper, settled 2026-11-04).** The paper's two rows, "Slopes face
   SE to W" and "Slopes face NW to E", can't describe land whose slopes face other ways.
   *Settled:* a `records` section, "Slope aspect", with two dropdowns on each row ("Slope faces"
   ___ "To" ___, each N, NE, E, SE, S, SW, W or NW; leave "To" blank for one direction), and as
   many rows as the land has slopes. "Aspect is flat" stays as printed. A `records` field gains
   an optional `options` list, which shows it as a dropdown; entries save as text as before, so
   nothing saved changes shape. The two old row ids are retired, not reused. Answers saved on
   them stay in the plan file but no longer show in the app, and the owner re-enters any that
   matter. There's no migration: the file still loads and nothing is rewritten.

### Source notes

- Worksheet 1 has two near-duplicate rows: "Tree density is high; tree crowns overlap" (under
  Wildfire risk) and "Tree density is **very** high; tree crowns overlap" (under Tree health).
  Both are kept, as printed.
- Worksheet 2's "Design/maintain access roads to meet fire suppression vehicle" is cut off on
  the page; p. 5 completes it as "…fire suppression vehicle standards". To be fixed and noted.
- The text layer is clean; the worksheets were also read from the page images.

## What Water Systems adds (EM 9243)

*Water Systems: Taking Care of a Precious Resource* (December 2019, 12 pp.) has the usual shape —
read, Worksheet 1, Worksheet 2, Results — but its Worksheet 1 ends with something new: instead
of one overall condition and a list of concerns, it rates **each water system on its own** and
asks for actions per system.
Status: **built** 2026-10-22 — decisions below settled as proposed; transcription checked by the maintainer.

| Pages | Content | Fits the engine? |
|---|---|---|
| 1–7 | Reading: wells, springs, agricultural irrigation water, ponds, septic, rainwater harvest, graywater, stormwater drainage, infrastructure management, follow the rules (by system), more resources | About step, as usual |
| 2 | "3 easy steps" (Worksheet 1 p. 8, Worksheet 2 p. 11) | About step |
| 8–9 | **Worksheet 1**, 11 sections, 47 rows, yes-no: Water sources (7 — what you have), Water rights, Potable water (well), Potable water (spring), Agricultural irrigation water, Ponds, Septic, Rainwater harvest, Graywater, Stormwater drainage, Infrastructure management | Yes. Water sources rows `describes`; questions phrased so "Yes" is good are `good-if-yes`; four are `concern-if-yes` (pond nuisance conditions; standing water after rain; drainage causing erosion; drainage picking up contaminants) |
| 9–10 | "Given your responses above, how would you characterize your current water systems?" — **A. Potable water · B. Irrigation · C. Ponds · D. Wastewater · E. Rainwater harvest · F. Graywater · G. Stormwater**, each rated **Excellent · Fair · Poor · Not sure** (no "Good") with "List actions you can take…" (5 lines each) | **New — Decisions 1 and 2** |
| 11–12 | **Worksheet 2**, 10 sections, 35 practices, the usual practice columns (Ongoing · Completed · Need to do · Consider · N/A), "Know the rules" included | Yes |
| 12 | **Results**: the usual follow-up actions prompt (10 lines) | Yes — `results` |

No concerns/healthy/not-sure lists are asked for, no example goals (`goalPrompts`), and the plan
template's page has the usual three boxes (no `summaryBoxes`). The Summary still lists concerns
and healthy conditions worked out from Worksheet 1, as it does for Soil. Related guidelines: none
by number ("other publications in this series" for drainage outside developed areas); the five
OSU publications it lists (EM 9101, 9104, 9207, 8752, 8651) go in references.

### Decisions (settled 2026-10-22, each as proposed)

1. **The per-system ratings and actions.** *Proposed:* a new optional review question,
   `systems` — a list of `{ id, title, prompt, sections }`. The Review step shows one block per
   system: its rating and its own action list (any length, like every list). `sections` names
   the Worksheet 1 sections it draws on (Potable water ← well + spring; Wastewater ← septic;
   and so on), so each block offers that system's concerns, "No" answers and "Not sure" rows as
   suggestions — "Given your responses above". In the Summary, every system's actions are
   offered as follow-up suggestions (the Results prompt asks to review Worksheet 1). Saved as
   `review.systems[id] = { condition, actions[] }`, default `{}` — additive.
   *Alternative:* one overall condition and one concerns list, as other guidelines — simpler,
   but loses the paper's seven ratings.
   *Built:* a worksheet concern already taken into a system's actions isn't offered again among
   the Summary's worksheet concerns — only as that system's action — so it can't become two
   follow-ups.
2. **Ratings without "Good".** *Proposed:* keep the existing condition values and let the canon
   say which it prints (`choices: ["excellent", "fair", "poor", "not-sure"]`), so the screen
   matches the paper. *Alternative:* show all five, adding "Good" the paper doesn't print.
3. **Water sources you don't have.** Most of Worksheet 1 applies to one source (spring, rainwater,
   graywater…). *Proposed:* as the paper — every section shows, and rows that don't apply are
   answered N/A. *Alternative:* a "Doesn't apply" button on each section heading that marks its
   rows N/A in one go (a small engine addition, useful to every guideline).

### Source notes

- Worksheet 2: "Exotic plants and animals are not put in ponds **than** can overflow…" — fixed to
  "that", and noted.
- Worksheet 1: "After significant rain, is water left standing in undesirable areas (…)" has no
  question mark — added.
- Worksheet 2's instructions read "management.Use" — space added.
- The text layer is clean; the worksheets were also read from the page images.

## What Streams adds (EM 9244)

*Streams and Riparian Areas: Clean Water, Diverse Habitat* (December 2019, 9 pp.) has the usual
shape — read, Worksheet 1, Review, Worksheet 2, Results — and fits the engine with one small
addition (Decision 1).
Status: **built** 2026-11-03 — decisions below settled as proposed; transcription checked by the maintainer.

| Pages | Content | Fits the engine? |
|---|---|---|
| 1–5 | Reading: vegetated buffer strips, keep it clean, leave it natural (wildlife, meander belt, culverts, roads, in-stream structure), livestock and grazing, follow the rules, resources | About step, as usual |
| 2 | "3 easy steps" (Worksheet 1 p. 6, Worksheet 2 p. 8) | About step |
| 6–7 | **Worksheet 1**, 7 sections, 35 rows, yes-no: Stream type (3), Beneficial uses (7), Riparian vegetation/buffer strip (5), Water quality (5), Streamside area (6), Infrastructure (5), Follow the rules (4) | Yes. Stream type, Beneficial uses and Follow the rules `describes`; vegetation `good-if-yes`; the other three `concern-if-yes`, as their section titles say |
| 7 | **Review**, on Worksheet 1's second page: areas of concern (5 lines), beneficial conditions present (5), overall condition, topics marked "not sure" (5) | Yes — `concerns` (not prioritized; the paper only says "list"), `healthy`, `investigate`; overall condition prints no "Good" — **Decision 1** |
| 8 | **Worksheet 2**, 21 practices with no section headings, then "Follow the rules: Do your practices comply?" (4 rows, yes-no). Columns **Already present/doing · Completed · Need to do · Consider · N/A or not feasible** | Yes — `columnLabels` (from Forests) renames the first column. **Decision 2** for the rows that read like headings |
| 9 | **Results**: the usual follow-up actions prompt (10 lines) | Yes — `results` |

No example goals (`goalPrompts`), and the plan template's page ("Stream and Riparian Area
Assessment") has the usual three boxes (no `summaryBoxes`). Related guidelines: Forests (EM 9245,
by number) and pastures (EM 9303, "pasture guidelines in the Rural Resource Series").

The course folder also has a filled-in copy, `Riparian Assessment-Example.pdf`. It is used as
evidence of how the paper is meant to be read, not as sample data.

### Decisions (settled 2026-11-03, each as proposed)

1. **Overall condition without "Good".** The paper prints Excellent · Fair · Poor · Not sure.
   *Proposed:* an optional `choices` on the review's `overallCondition` (the same field Water
   Systems' `systems` has), used by the Review step and its print part. Guidelines that don't set
   it keep all five. Additive. *Alternative:* show all five, adding a "Good" the paper doesn't print.
2. **Four practices that read like headings.** "Create and maintain a vegetated buffer strip",
   "Keep yard waste and other contaminants out", "Leave it natural" and "Manage livestock and
   grazing to minimize impacts" match the reading's headings, and each is followed by more
   specific practices. *Proposed:* answerable rows, as the paper prints them with answer boxes and
   the filled-in example ticks all four. *Alternative:* heading rows with no answer, which reads
   better but drops four rows the paper asks about.
3. **"Livestock grazing in or near riparian zone".** It sits under Beneficial uses, though pp. 4
   and 8 treat grazing as something to manage. *Proposed:* `describes`, as the paper places it (the
   example ticks "No" without comment). Worksheet 2's grazing practices still offer follow-ups.
   *Alternative:* `concern-if-yes`, so it is offered as a concern in the Review.

### Source notes

- Forests printed this guideline's subtitle as "Clean Water, Healthy Habitat"; corrected there to the
  publication's "Diverse Habitat".
- Worksheet 1's instructions read "assess your water systems" on both pages, carried over from
  Water Systems — corrected to "your streams and riparian areas".
- Worksheet 1: "Forest ractices rules" — corrected to "Forest practices rules".
- Worksheet 2 has no heading above its practices; "Management practices" is Groundwork's.
- Worksheet 2's rules include both "County and/or city riparian ordinance" and "City rules" — kept,
  as printed.
- The text layer is clean; the worksheets were also read from the page images.

## What Wildfire adds (EM 9247)

*The Home Ignition Zone: Protecting Your Property from Wildfire* (June 2020, 9 pp.; the course
copy is titled "Wildfire Preparedness") is the shortest guideline: **2 easy steps** — read, then
one worksheet — and a Results page. No review, no management-practices worksheet, no example
goals. Its one worksheet is a yes-no checklist of conditions, nearly all phrased so "Yes" is
good, and the Results page asks you to consider the "No" and "Not sure" answers.
Status: **built** 2026-11-05 — decisions below settled as proposed; transcription checked by the maintainer.

| Pages | Content | Fits the engine? |
|---|---|---|
| 1–6 | Reading: personal wildfire preparedness (Be Ready, Be Set, Go!; emergency kit and the six Ps; know your neighbor), the Home Ignition Zone and its three zones (immediate 0–5 ft: chimney to eaves, eaves to foundation, foundation to 5 ft; intermediate 5–30 ft; extended 30–100+ ft), a fire-resistant woodland beyond it, access, follow the rules, references | About step, as usual |
| 2 | "2 easy steps": read the guide, use the worksheet (p. 7) | About step |
| 7–8 | **Worksheet: Wildfire preparedness and home ignition zone assessment** — 7 sections, 43 rows, Yes · No · Not sure · N/A: Personal wildfire preparedness (4), Zone 1: chimney to eaves (9), Zone 1: eaves to foundation (6), Zone 1: foundation to 5 feet (5), Zone 2: 5–30 feet (7), Zone 3 and beyond (4), Access, water storage, signage (8) | Yes — one yes-no worksheet, labelled "Worksheet" (as Economics); every row `good-if-yes` (**Decision 4**) |
| 9 | **Results**: "Review the results of the worksheet. Consider any practices you checked in the 'No' and 'Not sure' columns. What are the most important potential follow-up actions?" (10 lines) | `results` — but the Summary offers "No" answers (as concerns) and not "Not sure" ones — **Decision 1** |

No Review step (as Soil, Water Systems and Economics), so the Summary's findings show the
concerns and healthy conditions worked out from the worksheet, grouped by section. The plan
template's page, "Home Ignition Zone/Wildfire Preparedness Assessment" (p. 6), has the usual
three boxes ("List your goals for this topic"), so no `summaryBoxes`. No `goalPrompts`. The usual
"30 minutes to an hour outside" time note fits (it's a walk around the house), so no `about.time`.
Related guidelines: Forests and Woodlands (EM 9245, by number, p. 6). Economics' "Wildfire
preparation" row already links here.

The worksheet's zones are distances from the house, not the plan's own management zones
(`zones.json`); nothing links them.

### Decisions (settled 2026-11-05, each as proposed)

1. **"Not sure" answers as follow-up suggestions.** The Results prompt names the "No" and
   "Not sure" columns. Today a guideline without a review offers only its worksheet concerns
   (here, the "No" answers) as follow-ups; "Not sure" rows are offered only in a Review's
   "topics to investigate", which this guideline doesn't have.
   *Proposed:* an optional `results.suggestNotSure: true` in the canon. Where it's set, the
   Summary adds a third suggestion box, "Rows you marked “Not sure”", beside the concerns, each
   with **Add as a follow-up** (the line reads "Find out: <row>", which the user can edit).
   Wildfire sets it; other guidelines don't change. Additive; nothing saved changes. A follow-up
   added this way remembers its row as `from: "not-sure:<row id>"`.
   *Alternatives:* do it for every guideline without a review (Soil, Water Systems and Economics
   would gain the box too, though their Results prompts don't mention "Not sure"); or no change —
   the user types those follow-ups themselves.
2. **The name in the sidebar and headings.** The chooser has shown "Home ignition zone" since
   the first build (the publication's title). The course calls the week "Wildfire Preparedness",
   the worksheet starts with personal preparedness, and the plan template names the page "Home
   Ignition Zone/Wildfire Preparedness". *Proposed:* `shortTitle` "Wildfire preparedness" — plain,
   and what the class calls it. The id stays `wildfire`, so nothing saved changes. *Alternatives:*
   keep "Home ignition zone"; or "Wildfire and home ignition zone" (longer in the sidebar).
3. **Two rows with the same wording.** "There is adequate separation between crowns of
   individual and clumps of trees" is printed under Zone 2 and again under Zone 3 and beyond.
   *Proposed:* both kept as printed, with their own ids. Suggestions already show each row's
   section beside it, and findings are grouped by section, so they read apart on screen; a
   follow-up taken from one says only the row's words, which the user can edit. *Alternative:*
   add the zone to both labels ("… (within 30 feet)", "… (beyond 30 feet)") as a noted change, so
   they also read apart once copied into a follow-up.
4. **Which way rows read.** Every row is phrased so "Yes" is good, and Results treats "No" as
   something to act on. A few are things many homes reasonably don't have — "Home has wildfire
   protection system installed (roof sprinklers or fire retardant applicators)", "Water storage
   structures for firefighting use", skylights, bridges. *Proposed:* all `good-if-yes`, as the
   paper's Results prompt reads them; a row that doesn't apply (no skylights, no bridge) is
   answered N/A, and a "No" the owner doesn't mind is simply not added as a follow-up.
   *Alternative:* `describes` for the sprinklers and water storage rows, so a "No" there isn't
   listed among the concerns.

### Source notes

- "If applicable, property has submitted Oregon's Defensible Space Act, SB 360 certification card
  to Oregon Department of Forestry (see References, page 6)" — the page reference is pointed at
  the About step's references.
- The last row's closing period ("…conform to county requirements.") is dropped, as no other row
  has one.
- "Use extra paper as necessary" is dropped from the instructions; notes take as much as needed.
- The worksheet title is "Worksheet: …", as printed — this guideline has only one.
- The text layer is clean; the worksheet was also read from the page images.

## Lists and suggestions

Decided 2026-10-07. Wherever a step offers worksheet rows to add to a list — the Review's
concerns, healthy conditions and topics; the Summary's goals and follow-ups — **your list
comes first**, then the suggestions still to add:

- **Your list** sits right under the prompt. It is numbered where order means priority:
  follow-up actions, goals (major goals are picked from them) and concerns where the
  guideline asks to prioritize (Wildlife). Healthy conditions and topics stay unnumbered.
- **Suggestions show only what isn't in your list yet.** Adding one moves it to the end of
  your list; the box ends with "3 of these are in your list above", or "All of these are in
  your list above" once nothing is left. Removing a line from your list returns its
  suggestion, in worksheet order. Editing a line's wording doesn't — each line remembers the
  row it came from (`from`).
- **Reordering:** each line can be dragged by its grip, or moved with its up and down
  buttons (the keyboard way). Dragging uses the browser's own drag-and-drop — no dependency.
- **No "completed" on follow-ups.** Whether an action is done belongs to its priority action
  record (planned → done → monitored, ROADMAP *Your plan*). Once that exists, a follow-up
  promoted to an action shows the action's status.

## Decisions

Settled 2026-09-30.

1. **Reading:** a short summary in Groundwork's words, the guideline's steps, a link to the
   publication in the OSU Extension catalog, and its reference and video links. OSU's text stays
   where OSU publishes it.
2. **Notes:** every worksheet item can have a note.
3. **Which way items read:** each item carries `reads` in the canon JSON, starting from the
   reading above; the maintainer checks it along with the transcription.
4. **First build:** the guideline chooser, the shared assessment page and data model, and the
   Wildlife guideline (EM 9250). Each other guideline is added as its publication is supplied.
