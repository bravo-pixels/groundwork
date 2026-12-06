# Field notes

**Status:** designed 2026-11-06; decisions settled the same day — all as proposed, with text
search added to Decision 5 at the user's request. **Built** 2026-11-06. As built: a new note
opens straight away for adding photos; the v1.2 weather log is off the roadmap (Decision 8); the
annual review's year at a glance lists the year's notes (newest first) rather than by month.
After a first look in the dev app: the search, place filter and a linked note live in the page's
address (`/notes?q=…&at=…&note=<id>`), so the app-wide **Back** button (top left of every page,
and ⌘[) — added with scroll restoration — returns from a place link to the same list and spot;
and a note shown on a Summary, a photo point or the annual review links by its date to
`/notes?note=<id>`, which scrolls to it and marks it.

ROADMAP.md, v1.0 *Monitoring*: "General monitoring notes with dates and optional photos, for
observations not tied to a project." v1.2 also lists a "Weather / seasonal observations log"
(Decision 8). A project's own monitoring already has its log on the action (docs/goals.md,
step 3); this is everything else you notice on the land.

## What the course asks for

- **EM 9335 p. 6**, *Other monitoring methods*: "If taking photos isn't an option for you, you can
  simply keep notes in a dedicated journal, or walk the land with a clipboard and a copy of the
  project monitoring sheet."
- **EM 9245** (Forests and Woodlands), *Maintain and improve wildlife habitat*: "Inventory the
  property for habitat characteristics and keep records of wildlife observations."
- The template has no page for it. Like section photos and the annual review, field notes are an
  app addition — the "dedicated journal", kept with the plan.

## What it looks like

A new sidebar item, **Field notes** (`/notes`), between Photos and Annual review — the
monitoring part of the plan: photos, notes, then the yearly look back.

### The notes page

- **Add a note** at the top: date (a plan date, today by default), what you saw (Decision 2), and
  optionally where — zones, photo points, guidelines (Decision 3). Saves straight into the list.
- The notes below, **newest first, under their year** (as Photos are), each showing its date, its
  text, its places as small links, and its photos as small squares.
- **Search and filter** above the list (Decision 5): a search box that matches words in a note's
  text — "bluebird", "broom" — and a place filter, *All · a zone · a photo point · a guideline*,
  so "every note about the creek" is one choice. The two combine; the list updates as you type,
  says how many notes match ("4 of 31 notes"), and **Clear** shows them all again. Matches ignore
  case and accents, and every word typed must appear, in any order.
- Each note opens to edit in place: text, date, places, **Add photos / Choose from your photos**,
  **Delete note**.

### Elsewhere (Decision 6)

- **Assessment Summary** — *Field notes* under findings: the notes naming that guideline, newest
  first, as material for the next time you assess ("Wildlife: 6 notes, latest May 2027").
- **A photo point's page** — the notes naming that point, under its photos.
- **Annual review** — the year at a glance adds "Field notes: 9", listing them by month.
- **Overview** — beside the photos line: "Field notes: 14 · latest May 2, 2027".
- **Photos** — a photo placed on a note shows "Field note, May 2, 2027" among its places.

## Data

New file `properties/<id>/notes.json`, additive (no existing file changes):

```jsonc
{
  "schemaVersion": 1,
  "notes": [
    {
      "id": "…",
      "date": { "year": 2027, "month": 5, "day": 2 },     // plan date, or null
      "text": "Pair of western bluebirds using the box on the north fence.\nFirst time in three years.",
      "places": ["zone:zone-pasture", "assessment:wildlife"],  // the photo places vocabulary
      "createdAt": "…", "updatedAt": "…"
    }
  ],
  "updatedAt": "…"
}
```

- `places` reuses the photo sidecar's place strings (`docs/photos.md`): `zone:<id>`,
  `point:<id>`, `assessment:<guideline>`, `description`. Removing a zone or point leaves its id,
  ignored, as everywhere else.
- **Photos join through their sidecars**, with a new place kind `note:<id>` — no change to the
  photo schema (places are checked only for shape). The photos stay in `photos/` as files.
- Kept newest first on disk, so the file reads as a journal from the top.

## Print

A print choice **Field notes**, after *Annual reviews*, ticked by default once there's a note
(Decision 7): the notes newest first under their year headings, each with date, places and text;
their photos two to a row after the note, unless *Photos at the end of each section* is off. With
no notes, nothing prints.

## Sample plan

Six notes across 2025–2026: deer browsing the planted oaks (Oak woodland, Forests) with a drawn
photo; the creek dry by early July (Creek crossing point, Streams); a bluebird pair (pasture,
Wildlife); the last spring frost (home site); scotch broom on the road cut (Wildfire, Mixed
conifer); and an undated elk note with no place at all.

## Decisions (settled 2026-11-06)

1. **Name.** *Proposed:* **Field notes**. *Alternatives:* *Journal* (EM 9335's word);
   *Observations*.
2. **Text.** *Proposed:* plain text with line breaks — quick to jot, prints compactly, matches the
   monitoring log. *Alternative:* rich text, as the vision and descriptions are.
3. **Tagging.** *Proposed:* only *where* — zones, photo points, guidelines (the places the plan
   already has); no topic list. *Alternative:* also a short fixed topic list (Wildlife sighting,
   Weeds, Water, Weather, Fire and fuels, Other).
4. **Projects.** *Proposed:* a note can't name an action — a project's observations go in its
   monitoring log, so there's one place to look. *Alternative:* allow `action:<id>` too, and show
   such notes on the action's Monitoring part.
5. **Browsing.** *Settled (the user asked for search):* newest first under year headings, with a
   text search (every word must appear, ignoring case and accents) and a place filter, combined.
   Search covers the note's text only — not its places' names or photo captions. *(Proposed
   was the place filter alone.)*
6. **Where notes show elsewhere.** *Proposed:* assessment Summary, photo point page, annual
   review's year at a glance, and a line on Overview. *Alternative:* also on each zone's row on
   Map and zones.
7. **Printing.** *Proposed:* its own choice, ticked once there's a note, newest first, with photos
   unless left out. *Alternative:* not printed — the journal stays on screen.
8. **The v1.2 weather log.** *Proposed:* field notes cover it — a frost date or a dry creek is
   just a note — and the v1.2 item is taken off the roadmap. *Alternative:* keep it for later, as
   a structured log (temperatures, rainfall).
9. **Release.** *Proposed:* v0.5.0 (`npm run release -- minor`), a new plan section.
