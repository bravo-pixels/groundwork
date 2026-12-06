# Related items

**Status:** designed 2026-11-12; all decisions settled the same day, as proposed. **Built**
2026-11-12. As built: the zone page is `/map/zones/:zoneId`, under *Map and zones* so the sidebar
keeps that entry highlighted; each zone's row links to it as "Everything about <zone>"; files can
be attached to a zone from its page (as on a Summary), which the design had left read-only.

In short: related items are already shown on most screens: each action, assessment Summary,
photo point, contact and annual review shows what's linked to it. Two places show none: zones
and goals. This finishes the feature there: a page per zone, and each goal lists its actions.

ROADMAP.md, v1.0 *Views*: "Contextual 'related items' panels on main screens."

The question this answers is *what else in my plan is about this?* Standing in the north pasture,
a landowner wants the pasture's actions, its photos and photo points, the notes from last spring's
walk and the soil test PDF in one place. In the paper binder that means flipping between tabs.

## Where it stands

The roadmap line was written before most of the plan's links existed. Since then, almost every
screen has grown its own related items, built with each feature:

| Item | Links it stores | What its screen already shows |
| --- | --- | --- |
| **Action** (`/actions/:id`) | `goalIds`, `zoneIds`, `contactIds`, `sources` (the follow-ups it came from), `monitoring.pointIds` | Its goals, zones, contacts with phone and email, the assessments it came from, watched photo points with *Then and now*, its photos and attachments. Already a full hub. |
| **Assessment** (Summary step) | — (others point to it) | Follow-ups with their actions' status, its goals, photos, field notes, attachments; its About step counts its references and links to References. Already a full hub. |
| **Photo point** (`/photos/:id`) | `zoneIds` | Its photos, field notes, the actions watching it. |
| **Contact** (card on Contacts) | — | The actions it's named on. |
| **Annual review** | `focusActionIds` | The year at a glance: actions, photos, field notes. |
| **Zone** (a row on Map and zones) | — (others point to it) | Its photos and *Actions here*. **Not** its photo points, field notes or attachments. **No page of its own**: everywhere a zone is named (a photo's places, a note's places), the link goes to the top of `/map`. |
| **Goal** (a row on Goals) | `from` (assessment or example goal) | Its text. **Not** the actions working toward it: `goalIds` lives on actions, and only the action side shows it. |

Field notes, photos and attachments join the plan through `places` (`zone:<id>`, `point:<id>`,
`assessment:<guideline>`, `description`, `action:<id>`, `note:<id>`), resolved to a name and link
by `placeInfo` in `src/features/photos/photoList.ts`.

So the gaps are narrow and specific: **zones** and **goals**. Everything else already shows what
touches it, beside the work, in that screen's own words.

## What this proposes

Not a generic panel added to every screen. A side panel on the action page or a Summary would
repeat what's already there, and on a calm app that is clutter. Instead, fill the two gaps, in the
same inline style the other screens use (Decision 1).

### A page for each zone (Decision 2)

`/map/zones/:zoneId`, under *Map and zones*: the place-based view the binder never had.

```
← Map and zones

North pasture                                   12 acres
Grazing; blackberry along the fence line.        [ Edit on Map and zones ]

Goals                    (through its actions)
  Restore native grasses in the pastures

Actions
  Clear the brush along the lane         In progress · Fall 2026
  Reseed the north pasture               Planned · Spring 2027

Photo points
  North gate             4 photos · latest May 2027

Photos                   (the zone's own, as on its Map row)
  [ ] [ ] [ ]

Field notes
  May 2, 2027   Blackberry coming back along the east fence…
  Oct 9, 2026   Ground still dry after the first rain…

Attachments
  Soil test, north pasture (PDF) · Soil · 2026
```

- **Read-only, except what's already editable inline elsewhere.** The zone's name, acres and
  description are edited on *Map and zones*, as now. Actions, notes and attachments are edited on
  their own pages, and each item here links there. One record, one place to edit it, as with the
  Timeline (`docs/timeline.md`, Decision 8).
- **Every section hides when empty**; a zone with nothing yet says "Nothing in the plan names this
  zone yet. Name it on an action, a photo, a field note or an attachment."
- **Reached from:** the zone's row on *Map and zones* (its name becomes a link), and every place
  that names the zone (Decision 4).
- **Photos:** the zone's own (`zone:<id>`), with adding and taking off as on the Map row. Photos at
  its photo points stay on those points, summarised in the Photo points line.

### Each goal lists its actions (Decision 3)

On the Goals page, under each goal:

```
Restore native grasses in the pastures
  Actions: Reseed the north pasture (Planned) · Clear the brush along the lane (In progress)
```

Each a link to its action. A goal with none says nothing; the *Priority actions* page is where
actions are made. This is the reverse of the goals an action already shows, the same way a
contact card lists its actions.

### Smaller fills

- **Photo point page** adds its zones (from `zoneIds`) as links to the zone pages.
- **Attachments on a photo point.** Not now: attachments aren't offered there today and nothing
  asks for it.

## The zones table (2026-11-12, after review)

In the dev app, the zones on *Map and zones* were too much to take in: every zone was an open
form with its photos, action links and buttons, five of them stacked. Of three drawn layouts the
user chose **the paper's table, with each zone edited on its page**, as photo points already
work: a list, and a page per item where it's edited and its photos live.

### Map and zones

```
Management zones
Divide your property into zones you manage differently — …

Zone or unit                        Acres   Description, main uses, notes
Home site and garden                    2   House, shop, garden and the old       ↑ ↓
3 actions · 2 photos · 1 note               orchard trees.
Irrigated pasture                       9   Flood-irrigated; 6 cow-calf pairs…    ↑ ↓
2 actions · 1 photo point

Your zones add up to 38 acres.

Add a zone   [ Zone name            ]  [ Add zone ]
```

- **The template's p. 3 table**, read-only: zone (a link to its page), acres, and description.
  Under each name, a quiet count of what names it: actions, photo points, photos, field notes,
  attachments, leaving out any that are none.
- **Order** with up and down arrows on each row, saved straight away, as photo points are.
- **Adding** takes a name and opens the new zone's page, where the rest is filled in, as adding a
  photo point does.
- **The acreage check** stays under the table.
- No photos, action links or form fields on this page any more: they're on each zone's page.

### The zone page

Goals come before Actions (the user's change after review): the reason before the work.

Read-only at the top, as designed. Under everything that names the zone, **Zone details**: the
form to change its name, acres and description, with *Save zone*, and *Remove zone* with a
confirmation saying what happens ("The 3 actions, 2 photos and 1 note that name it stay in your
plan, without it."). As before, removing a zone takes it out of its photos' places; notes,
attachments, actions and photo points keep the old id, which the app no longer shows. This mirrors a photo point's *Finding this spot again* and its
*Delete photo point*. Removing a zone returns to *Map and zones*.

This changes the design's "the zone itself is edited on Map and zones": the zone page is now
where a zone is edited. Nothing stored changes.

## Data

Nothing new is stored. Every list is worked out from links already saved: `zoneIds` on actions
and photo points, `places` on photos, notes and attachments, `goalIds` on actions. No migration,
and old plans show their links at once.

The derivations live as pure functions beside each feature (a `zoneLinks.ts` in
`src/features/map/`, the goal's actions in `actionLinks.ts`), tested like `notesAt` and
`attachmentsAt`.

## Print

Nothing new prints (Decision 5). The zone page is a working view, not part of the paper template,
which keeps zones as a table on p. 4.

## Sample plan

The sample plan's zones already have actions, photos, a photo point and notes. The well water
test is also placed on *Home site and garden*, so every section of a zone page shows (CLAUDE.md, *Testing*).

## Decisions (settled 2026-11-12, all as proposed)

1. **Panel or fill the gaps.** *Proposed:* fill the two gaps (a zone page, a goal's actions) inline,
   and leave screens that already show their links as they are. *Alternative:* the roadmap's
   literal reading, a consistent "Related" side panel on every main screen, gathering the same
   things in the same layout everywhere. More uniform, but it repeats most of what action and
   assessment pages already show, and the sidebar plus a panel leaves the work itself squeezed.
2. **Zone page or a fuller zone row.** *Proposed:* a page per zone, `/map/zones/:zoneId`. Links to a
   zone finally go somewhere specific, and the Map page stays a table to edit. *Alternative:* open
   each zone's row on *Map and zones* to show everything in place. No new page, but the Map page
   gets long, and links can only scroll to the row.
3. **Goals.** *Proposed:* each goal lists its actions with their status. *Alternative:* also a page
   per goal with the actions' photos and notes; goals are broad, so this would gather a lot loosely.
4. **Links that name a zone.** *Proposed:* every zone place (a photo's places, a note's places, an
   attachment's places, an action's zones, a photo point's zones) links to the zone page, by
   changing `placeInfo`'s `to` for zones. *Alternative:* leave them pointing at *Map and zones*.
5. **Printing.** *Proposed:* nothing new. *Alternative:* a print choice for a one-page zone sheet to
   take into the field.
6. **The roadmap line.** *Proposed:* reword it to what's built ("Zone pages, and goals list their
   actions") and tick it, closing v1.0 *Views*. *Alternative:* keep the original wording.
7. **Release.** *Proposed:* v0.15.0, a minor release (the last v1.0 *Views* item). Nothing new is
   stored, so no migration. *Alternative:* a patch release.
