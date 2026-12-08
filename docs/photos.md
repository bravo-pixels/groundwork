# Photos and photo points

**Status:** designed and built 2026-10-26. *Photo point timelines* was built 2026-12-03.
*Simpler photos*, at the end, was planned and built 2026-12-05. Each later section
replaces the ones above it where they differ.

ROADMAP.md has this under v1.0 *Monitoring* ("Photo points" and "Photos attachable to any
section"). It moves up, to be built next, before Streams, Wildfire and Goals: other sections are already
asking for photos (the property description's history, assessment findings, zones), and the
Priority actions' *Monitored* stage is built on it. So photos go in first as a shared piece, and
Actions later uses them rather than building their own.

## What the course asks for

EM 9335 p. 6, *Photo point monitoring*: take a photo at the start of a project, at the end, and
again from the same spot over time, to show change. Its tips:

- put a stake (capped rebar) where you stand, so you can find the spot again;
- keep a recognizable object, like a tree, in the frame so you can line up the shot again;
- take repeat photos at the same time of year, so seasonal change doesn't hide the effect of
  your work;
- name the files with a description and date.

The template's p. 14, *Project photo monitoring*, is one action with a before photo, an after
photo, their dates, and notes (mapped in `docs/plan-template-mapping.md`).

**Historical photos are photo points too.** An old photo of the barn or the creek is the
first photo at that point. Its date is often only roughly known ("about 1950"), so photo dates
are plan dates, not exact days (see *Dates* below).

## The two ideas

1. **A photo** is a file in the plan folder with a date, a caption, and a list of the places it
   belongs: a photo point, a section of the plan, a zone, later an action. One photo can belong
   to several places: a photo-point shot can also illustrate the Forests summary.
2. **A photo point** is a named spot you photograph from again and again: what marks it, which
   way the camera faces, which zones it's in. Its photos, in date order, are its record, and
   any two of them can be compared side by side.

## What it looks like

### Photos page (new sidebar item, last — after Resource assessments, where Monitoring sits in the plan)

Two parts:

- **Photo points:** one card per point with its name, the latest photo, how many photos it has,
  and the years they cover ("6 photos, 1952–2026"). *Add a photo point*.
  Empty state: "No photo points yet. Add one where you'll come back to take the same photo
  again."
- **All photos:** every photo in the plan, newest first, grouped by year, each showing where it
  belongs ("North gate point · Forests"). *Add photos* (several at once). This is where photos
  land before they're placed, and it answers "where did I put that picture?"

### A photo point (`/photos/<point-id>`)

- **Details:** name; *What marks the spot* (the stake, the landmark in frame); *Which way the
  camera faces* (free text: "north, toward the big oak"); zones; notes.
- **Compare:** two photos side by side, the same height, each with its date under it. They
  start as the earliest and latest; a picker under each lets you choose any other. On a
  narrow window they stack. No slider or animation (design notes: calm, no decorative motion).
- **All photos at this point:** a strip in date order. Each shows its date and caption, and
  opens larger on click. *Add photos* here attaches new ones to the point; *Choose from your
  photos* attaches ones already in the plan.
- **Tip:** the EM 9335 reminder, shown once near *Add photos*: the same time of year, the same
  object in frame.

### Photos in other sections

One shared component, `SectionPhotos`, is placed on a section page: a heading ("Photos"), its
photos with dates and captions, *Add photos*, and *Choose from your photos*. Taking a photo off
a section only removes it from that section, never from the plan. Photos are deleted on the
Photos page, which says where else the photo is used first.

Where it goes first:

| Section | Where on the page | Attached as |
|---|---|---|
| Property description | below *Background and history* (historical photos) | `description` |
| Each resource assessment | on the Summary step, under main findings | `assessment:<guideline>` |
| Map and zones | in each zone's row | `zone:<zone-id>` |
| Priority actions (when built) | the action's monitoring tab: before/after | `action:<action-id>` |

The table can grow. Any section that wants photos adds the component and a new kind of place.

### Opening a photo

Clicking a photo opens it larger in a dialog, with its date, caption, where it belongs (each a
link), and *Edit* (date, caption, places). The arrow keys step through the photos of whatever
list it was opened from. An action's before and after open the same way, to look only (no *Edit* or
*Delete*; they're changed on the point's page), and step through every photo at that point,
oldest first.

### Overview and sidebar

The sidebar gets a *Photos* item. It has no done/not-done marker, since photos are never
finished. Overview gains a line under the vision excerpt: "4 photo points · 31 photos ·
latest October 2026". Overview's status rules (`progress.ts`) don't count photos.

### Printing

- **Photo points** print after the assessment summaries, one page per point, in the
  template's p. 14 shape: the point's name and details, then the compared pair (earliest and
  latest unless you chose others) with dates, then the rest of its photos smaller, two to a
  row, with dates and captions.
- **Section photos** print at the end of their section, two to a row, with dates and captions.
- The print choice list (`printSections.ts`) gets *Photo points* as its own choice, and
  *Include photos* as an option, since photos use a lot of ink.

## Data

Already sketched in CLAUDE.md and the template mapping. This settles it.

```
properties/<id>/
├── photo-points.json
└── photos/
    ├── 1952 North gate 3f2a.jpg     # the photo, exactly as it came
    └── 1952 North gate 3f2a.json    # its sidecar, same name
```

**`photo-points.json`:**

```json
{
  "schemaVersion": 1,
  "points": [
    {
      "id": "north-gate",
      "name": "North gate",
      "marker": "Capped rebar 3 ft left of the gatepost; the big oak in frame",
      "facing": "North, toward the oak",
      "zoneIds": ["upper-pasture"],
      "notes": "",
      "compare": null
    }
  ],
  "updatedAt": "2026-10-26T18:00:00.000Z"
}
```

`compare` is `null` (earliest and latest) or `{ "from": <photo-id>, "to": <photo-id> }` once you
choose another pair. Points are kept in the order you arrange.

**Photo sidecar `photos/<photo-file>.json`:**

```json
{
  "schemaVersion": 1,
  "id": "3f2a9c1e-…",
  "file": "1952 North gate 3f2a.jpg",
  "takenOn": { "year": 1952 },
  "caption": "Looking north from the gate, the year the barn was built",
  "places": ["point:north-gate", "description"],
  "role": null,
  "addedAt": "2026-10-26T18:00:00.000Z"
}
```

- `places` lists where the photo belongs: `point:<id>`, `description`, `assessment:<guideline>`,
  `zone:<id>`, later `action:<id>`. These are plain strings checked by a Zod pattern, so a new
  kind of place is an addition, not a migration. An empty list means "not placed yet".
- `role` is `"before"`, `"after"` or `null`, for the template's p. 14 pair on an action.
  It's unused until Actions.
- Removing a place a photo points to (deleting a zone or a photo point) takes that place out of
  the photo's `places`. The photo stays.

**Files:** stored exactly as they came, judged by their content as maps are: JPEG, PNG, and
HEIC (iPhone photos, which the macOS app shows; the browser dev preview can't, so the sample
plan and smoke tests use JPEG and PNG). Nothing is resized or re-encoded. Deleting a photo
removes the file and its sidecar together.

**File names** follow EM 9335's tip ("descriptive name and date"), so the folder reads well in
Finder: the date as known, then the photo point's name (or else the caption, or else the name the file came with),
then the first four characters of the photo's id, so two names never collide:
`1952 North gate 3f2a.jpg`, `1978 summer Creek crossing 0b7d.heic`,
`2026-10-14 Forest edge 9e41.jpg`. Letters, digits, spaces and hyphens only, the description
cut to 40 characters. The name is made once, when the photo is added, and **never renamed**:
renaming files under sync software (iCloud, Dropbox) invites duplicates and conflicts, and the
sidecar is what holds the current date and caption. The `id` stays the photo's identity; the
file name is only a label.

**Dates:** `takenOn` is a plan date (`src/lib/schema/planDate.ts`): a year, a season, a month,
or a day, so "1952" and "Summer 1978" work for historical photos. When a JPEG carries the date
the camera recorded (EXIF `DateTimeOriginal`), it fills in the exact day. The reader is about
fifty lines of our own code, no dependency (`src/features/photos/exifDate.ts`). It reads JPEG
only: HEIC and PNG keep EXIF elsewhere, so their date starts empty for the user to fill in.
`takenOn` may be `null` when the date isn't known at all. The old note in the mapping and in
`planDate.ts` ("photo dates are exact days") changes to match. Nothing is saved yet, so this
isn't a migration.

**Loading:** at property load, `listDir("photos")` and read each sidecar. Photo files are read
only when shown (as object URLs, through `useFilePicture` in `src/lib/`) and released when they're
off-screen. Phone photos are 3–12 MB each, so grids show at most a page at a time and load
lazily. If that is slow with a few hundred photos, small preview copies come later: a separate
decision, not built now.

**Store:** a `photos` slice in `plan.ts` (`PropertyContent`, `NO_CONTENT`,
`loadPropertyContent`, a save-status pair), following the maps pattern. One sidecar is written
per change, so editing one caption never rewrites the others. That keeps sync conflicts small.

## Build order

1. Schemas (`photoPoints.ts`, `photo.ts`) + plan paths + EXIF date reader, with tests. *Done
   2026-10-26.*
2. Store slice, round-trip, write-failure and corrupt-sidecar tests (a bad sidecar shows that
   one photo as unreadable, it doesn't hide the rest). *Done 2026-10-26:* `savePhotoPoints`,
   `addPhotos`, `updatePhoto`, `deletePhoto` in `src/stores/plan.ts`; deleting a zone or a
   photo point takes it out of its photos' places.
3. Photos page: all photos, adding, the photo dialog, editing, deleting. *Done 2026-10-26:* `/photos`
   (`src/routes/PhotosPage.tsx`, `src/features/photos/`), last in the sidebar; the dialog is
   shadcn's, on Radix Dialog from the `radix-ui` package already installed.
4. Photo points: list, point page, compare. *Done 2026-10-26:* cards on `/photos`, `/photos/<point-id>`
   (*Then and now* compare, the point's photos oldest first, *Finding this spot again*
   details). `ChoosePhotosButton` puts photos already in the plan into a place, for reuse in
   step 5. Points aren't reordered yet: new ones go last.
5. `SectionPhotos` on Property description, assessment Summary, zones. *Done 2026-10-26:*
   under *Background and history*, under *Main findings*, and in each saved zone's row (a
   zone takes photos once it's saved). *Take out* removes a photo from that place only.
   Photo points can also be reordered on the Photos page (arrows on each card, saved at once).
6. Print parts; Overview line; sidebar item. *Done 2026-10-26:* `PhotoPointPrint` (a sheet per point, blank sheet
   with none), `PhotosPrint` at the end of the description, map-and-zones and summary sheets;
   print choices *Photo points* and *Photos at the end of each section*; *Print photo points* on
   the Photos pages; Overview line under the vision (`PhotosLine`).
7. Sample plan: two photo points with a few made-up photos (small drawn images, like the
   sample map's `sketch.png`, to stay inside the browser shim's `localStorage`), including one
   historical photo dated only by year. Smoke test: add a point, add two photos, compare them. *Done 2026-10-26:*
   seven drawings, two points, photos in the description, the Forests summary and two zones
   (docs/sample-plan.md); the sample-plan test checks they load with none unreadable.

## Decisions

Settled 2026-10-26, all as proposed:

- **Build order:** next, before Streams (EM 9244), Wildfire (EM 9247) and Goals.
- **File names:** readable, made once and never renamed (see *Files* above). CLAUDE.md's
  `<uuid>.jpg` changes to match.
- **HEIC:** accepted as it comes.
- **First sections:** Property description, each assessment's Summary, and each zone.

## Photo point timelines (built 2026-12-03)

From using v1.0.7: with two photos at a point, neither could be changed. Each menu blocks the
photo on the other side, so the only obvious way out was to delete one. And a point is really a
series: a photo at the start, another two years later, another at five.

**One photo point is one timeline.** A zone can have as many as you like, each separate. There is
no new "group" record: a photo point already holds its own photos and its own compared pair, and
already names its zones.

### The photo point page

```
Then and now
[ Before: Nov 2026        ]   [ After: Nov 2031         ]

Photos from this point
Nov 2026          Nov 2027          Nov 2028          Nov 2031
Start             1 year later      2 years later     5 years later
[photo]           [photo]           [photo]           [photo]
[BEFORE] After    Before  After     Before  After     Before [AFTER]
Replace Take out  Replace Take out  Replace Take out  Replace Take out
```

(Capitals mark a lit button.)

**Order**
- Photos run oldest to newest. The earliest dated photo is *Start*.
- Photos with the same date stay in the order they were added.
- Adding an older photo makes it the Start.

**Time labels** come from the dates, never from the buttons.
- Under 45 days: days. Under 11 months: months. After that: the nearest year, so a retake a
  week early still says "2 years later".
- Same day as the Start: "Same day".
- If either date isn't an exact day: "About 5 years later", or "About the same time".

**Photos with no date** go last, under *Needs a date*, with no time label. Today they go first,
which would make an undated photo the Start. This matters because dates aren't read from HEIC
(iPhone) photos. Other photo lists keep their order.

**Before and After buttons** replace the two menus.
- Each photo has both. One Before and one After are lit, for the two photos shown large, whether
  the user or the app picked them.
- Until the user chooses, the app picks the first and latest dated photos. If fewer than two have
  dates, it fills in with undated ones in the order they were added.
- Clicking a button saves both sides, so a photo added later doesn't change the pair.
- Clicking a button on the photo used for the other side swaps the two.
- Clicking a lit button does nothing.
- With one photo, Before is lit and the After frame is empty.
- If a chosen photo leaves the point, the other choice stays and the app fills the empty side.
- A failed save shows an error. Today it shows nothing.

**Replace** takes a new photo or one already in the plan. The new photo joins the point, then the
old one is taken out. If the old one was lit, the new one takes its button. The new photo sits
where its own date puts it.

**Take out** removes the photo from this point only. Neither button deletes a photo from the plan.

### The zone page

Each photo point gets a block: name (a link), photo count, its Before and After photos, and the
whole timeline in small with time labels. No buttons: changes are made on the point's page. A
point that looks over two zones shows on both.

*Add photo point* is always there, even when the zone has none. It takes a name, ticks this zone,
and opens the new point, as on the Photos page.

### Print

The two lit photos large, then, with more than two, the whole timeline smaller. Every photo has its
date and time label.

### The action page

*Monitoring* keeps one Before and one After, as on the template's p. 14. Its buttons also light
up for photos the app picked. Its rule for picking stays the same.

**New photo point** (after v1.1.0): an action could only pick points that already existed. It now
has a *New photo point* box under the menu, always shown. The box makes the point with the action's
zones, puts it on the action, and stays on the page. Once it has a name, the action's photos are
offered as the point's first photos, none ticked; they stay on the action too. The point and its
photos save at once; the action's link to it saves with the action. The wording now says what each
is for: *Photos* are this job's before and after, *Photo points* are optional and for later years.

### Saved data

No change. The pair uses `compare`, as now; `null` still means the app picks. Order and time
labels are worked out, not saved.

### Build order

1. Order, time labels and pair rules in `photoList.ts`, with unit tests.
2. Photo point page, its smoke test and the Photos help topic.
3. Zone page. The sample's *North gate* already has three dated photos.
4. Print.
5. Action page buttons.

### Not in this plan

- **An action's marks are shared.** `role` is saved on the photo, so a photo in two actions has
  one mark for both. Fixing it changes saved data (`docs/goals.md`), so it needs its own decision.
- **Several pairs inside one point.** A second view is a second photo point.
- **Reminders at 2 or 5 years.** Season reminders stay as they are.

## Simpler photos (built 2026-12-05)

**Status:** built 2026-12-05. Decided the same day: the three rules below, and option (a) for
the actions' Before / After marks. Where the build differs from the plan, each step's note under
*Build order* says how.

From using v1.x: there were too many ways to do the same thing. Photos could be added from seven
pages, each with *Add photos* and *Choose from your photos*; photo points could be made on three;
and an action's *Monitoring* had four photo ideas in one section (its Before / After frames, its
own photo grid with Before / After buttons, a menu of points, and a *New photo point* box). A photo
could be "Before" in two separate systems: an action's marks and a photo point's pair.

The data was never the problem. Every photo is already stored once, with a list of the places it
belongs, and a change made anywhere shows everywhere. The fix is fewer controls and one idea for
comparing over time.

### Three rules

1. **Photos sit on pages.** Any page that has photos shows them in a grid with one button:
   **Add photos**. The new photos go into the one library with this page already ticked as
   their place.
2. **Everything else happens in the photo.** Click it to open it, then *Edit photo details*
   (date, caption, *Where it belongs in your plan*) or *Delete photo*. Pages have no other photo
   buttons.
3. **Comparing over time is a photo point's job, and only a photo point's.** A photo point's
   page is the only place with a timeline and Before / After. An action's before and after are
   a photo point's.

How it reads to someone new:

> Add photos on any page. Click a photo to change it. To watch a spot change over the years,
> make a photo point on the Photos page.

### Page by page

**Photos page**
- **Add photos**, as now.
- Photo point cards, with arrows to reorder them, and **Add photo point**, as now. This is the
  only place a photo point is made.
- *All photos*, newest first, grouped by year. New: a **Not placed yet** group at the top for
  photos that belong nowhere, and one **Show** menu to see only the photos of one place (a zone,
  a photo point, an action, a section, or *Not placed yet*).
- The page can be opened with *Add photo point* filled in: `/photos?new-point&zones=<id>,<id>`
  ticks those zones in the new point. Zone and action pages link here.

**A photo point's page**
- *Then and now*, the timeline with time labels, and Before / After buttons under each photo,
  as now (*Photo point timelines*).
- **Add photos**, and *Finding this spot again* (the point's details, its retake reminder,
  *Delete photo point*), as now.
- Removed: *Replace*, *Take out* and *Choose from your photos*. To swap a photo, add the new one
  and delete the old one. To take one off the point, untick the point in the photo. To put a
  photo already in the plan on the point, tick the point in the photo.

**Property description, assessment Summaries, field notes**
- The photo grid and **Add photos**. The hint under the heading adds: "Photos added here are also
  on the Photos page."
- Removed: *Choose from your photos* and *Take out*.

**A zone's page**
- *Photo points*: each point that looks over the zone, read-only, as now (name as a link, photo
  count and years, its Before and After, its timeline in small).
- Removed: the *Add photo point* form. With no points: "No photo points in this zone yet.
  [Add one on the Photos page]", linking to the Photos page with this zone ticked.
- *Photos*: the grid and **Add photos**, without *Choose from your photos* or *Take out*.

**A priority action's page: *Monitoring***
1. **Before and after.** Each photo point the action is watched from, with its name as a link,
   its Before and After large with their dates, and its photo count and years. A **Remove**
   beside each takes the point off the action; the point and its photos stay.
   **Watch from a photo point** is the menu of points not yet on the action.
   With no points, the frames are empty and say: "Before and after come from a photo point: a
   spot you photograph before the work and again when it's done. [Add one on the Photos page]",
   linking with the action's zones ticked. *Photo notes* stays under the frames.
2. **Photos.** The action's own photos (the crew at work, the materials) in the grid with
   **Add photos**, like any other page. No Before / After buttons.
3. **Monitoring log**, as now.

Removed: the *New photo point* box, the action's own Before / After buttons and marks, and
`beforeAndAfter` in `src/features/actions/monitoring.ts`.

**Overview** keeps its photos line. **Print** keeps its parts; an action's printed *Project photo
monitoring* page (template p. 14, `MonitoringPrint`) takes its pair from the action's first photo
point instead of the marks.

### Saved data

`role` comes off every photo sidecar: the action's Before / After now lives on a photo point
(`compare`), which already holds a pair. This removes a field, so it is a migration
(`docs/migrations.md`), with option (a):

**`2026-12-action-photo-points`.** For each action with at least one photo (`action:<id>` in a
photo's `places`):

- Work out the pair it shows today: the marked Before and After, otherwise the earliest and
  latest, by the current `beforeAndAfter` rule.
- Skip the action if both photos of that pair are already at a photo point the action is watched
  from. Nothing is lost.
- Otherwise make a photo point:
  - **id** `action-<actionId>`, so running it twice makes the same point and never a second one;
  - **name** the action's title;
  - **zones** the action's zones;
  - **compare** the pair (`from` the Before, `to` the After).
- Add `point:action-<actionId>` to the pair's photos. They keep `action:<id>` too, so they stay
  in the action's *Photos*.
- Add the point to the action's `monitoring.pointIds`, first in the list.
- Then take `role` off every photo sidecar, whether or not it was used.

The note the person sees before updating names each action and its new point, e.g.
"Blackberry removal along the creek: its before and after (Mar 2025, Sep 2026) become a new photo
point, *Blackberry removal along the creek*." An action with a single photo gets a point with
that one photo as its Before.

**This migration touches more than one file**: `actions.json`, `photo-points.json` and every
photo sidecar under `photos/`. Today a `Migration` names one file (`path(propertyId)`) and sees
only that file's JSON. It needs either a migration that reads and writes several files of a
property together, or a way to name a folder of sidecars. That is a change to the migration
system (the storage side), so it is settled before building. See *Open question* (settled).

`photo-points.json` and `actions.json` keep their shape. Only sidecars lose a key.

### Build order

1. **Migration system:** let one migration read and write several files of a property, with
   tests. Then `2026-12-action-photo-points`, with unit tests: the pair as shown today, the skip,
   running it twice, one photo, no photos. *Done 2026-12-05* (`docs/migrations.md`, *Migrations
   over several files*). The migration isn't in `MIGRATIONS` yet: its photos are checked against
   `PhotoSchema` before they're written, which still requires `role`.
2. **Schema:** `role` off `PhotoSchema`, and the migration added to `MIGRATIONS` in the same
   change (Zod drops unknown keys, so neither can ship alone). Released sample plans open with it
   pending and cleanly after it (`releasedPlans.test.ts`). Action monitoring and its print take
   the pair from the first watched point. *Done 2026-12-05.* Because the marks went, the action
   page's Before / After buttons went with them, and its *Before and after* already shows the
   first point's pair with a link to it; the rest of step 3 is still to do. The sample plan was
   run through the migration (its pump house roof got the *Pump house* point, named and
   described by hand afterwards), so `?sample` opens without the update note.
3. **Action page:** *Before and after* from points, *Photos* as a plain grid, the *New photo
   point* box and Before / After buttons gone. *Done 2026-12-05*, with two pieces brought
   forward so nothing pointed at a form that was about to go: the Photos page opening with *Add
   photo point* ready (step 5), and the zone page's form becoming the link (step 4). As built:
   - The link to the Photos page also carries the action (`&action=<id>`); the new point is put
     on the action when it's made, so there's no coming back to choose it from the menu.
   - The link shows always, not only with no points: "Add a photo point on the Photos page", or
     "Add another …" once there is one. The same on the zone page.
   - With several points, each shows its pair; the first prints on p. 14, and the page says so.
   - A point's *Take out* on the action is now *Remove*, so it isn't mistaken for a photo's.
4. **Section, zone and point pages:** *Choose from your photos*, *Take out* and *Replace* gone;
   ~~the zone's *Add photo point* form becomes the link~~ (done in step 3); the hint line on
   section grids. *Done 2026-12-05.* `ChoosePhotosButton` and `ReplacePhotoDialog` are deleted,
   and `PhotoGrid` and `SectionPhotos` lost the props that only served them. The hint reads "Photos
   added here are on the Photos page too. Open one to change it or say where else it belongs." A
   photo unticked from the place it was opened from leaves that list, so its dialog closes. The
   help answers on one photo in several places, and on taking one off, now say to use *Edit photo
   details*.
5. **Photos page:** *Not placed yet* and the *Show* menu. (Opening with *Add photo point* ready
   was done in step 3.) *Done 2026-12-05.* As built:
   - The menu is called **Where**, with *All places* first, as on Field notes, and its choice is
     in the address (`?at=`) the same way. It lists only places that have photos, each with how
     many ("Home site and garden (zone) · 2"), and *Not placed yet* when there are any.
   - A photo counts as not placed when it has no places, or only ones that are gone (a deleted
     zone's). With *All places*, those photos show once, at the top; the rest follow by year.
   - The help answer *Where did I put that picture?* names both.
6. **Sample plan** (`docs/sample-plan.md`): its actions' photos made into points, so `?sample`
   opens without the update note. Smoke tests for adding on a page, editing places in the photo,
   and an action's Before and after. The Photos help topic (`docs/help.md`) rewritten to the
   three rules. *Done 2026-12-05.* The sample plan, smoke tests and help answers were kept up to
   date as each step landed; this step rewrote the topic's Photos paragraph as the three rules,
   in a short list.

### Open question (settled)

- ~~How a migration spans several files.~~ Settled 2026-12-05: it names fixed files and folders
  and gets all their JSON together (`docs/migrations.md`).

### Not in this plan

- **Subject tags** (wildlife, erosion, a species). If *Show* and captions fall short after some
  use, a `tags: []` list on sidecars, kept apart from places and added to `ROADMAP.md` first.
  (Taken up in *Tags*, below.)
- **Search** on the Photos page. Left out to keep the page small; it can join *Show* later.

## Tags, and choosing from your photos (decided 2026-12-05)

**Status:** decided 2026-12-05, all four decisions as proposed (layout A of two drawn).

From using v1.1.3, two requests:

1. **Tags.** The *Where* menu shows one place at a time, and only places. A photo can carry
   tags the person makes up ("wildlife", "erosion", "blackberry", "old prints"), and the tags
   are how the Photos page is filtered and arranged. "Way more robust than a dropdown menu."
2. **Choosing from your photos on a photo point.** A point's *Add photos* only takes files from
   the computer. A photo already in the plan (an old print scanned last month, a shot added on
   the Field notes page) can be put on the point only by opening it and ticking the point, which
   wasn't found. This brings back, on the point's page, part of what *Simpler photos* rule 2
   took away.

### Tags

- **What a tag is.** A short word or phrase the person types on a photo. Stored as typed, matched
  ignoring capitals and accents, so "Wildlife" and "wildlife" are one tag. No list of tags to
  manage: a tag exists while some photo has it.
- **Where it's added.** In the photo: *Edit photo details* gains **Tags**, a box that adds a tag
  on Return and suggests the plan's existing tags as you type; each tag shows with an × to take
  it off.
- **Filtering.** The *Where* menu becomes a row of tags under *All photos*: **places** (zones,
  photo points, actions, sections, *Not placed yet*) and **your tags**, each with its count.
  Click one to show only those photos; click another to narrow further (photos with both);
  click again to let go. *Show all* clears them. The choice stays in the address (`?tag=`,
  `?at=`), as now. Where a library has both, they're two tabs, **Your tags** first and
  **Places** second (asked for 2026-12-06, as both lists grew), each saying how many of its own
  are chosen; it opens on *Places* only when the address chose places and no tags.
- **Arranging.** By year, as now, or by tag: one group per tag, A–Z, a photo with two tags
  showing in both, and *No tags* last. By tag has no *Not placed yet* group at the top: every photo is under
  its tags.
- **Elsewhere.** A photo's tags show under it on the Photos page (with its places), and in the
  photo, each a link to the Photos page showing that tag. Not printed.

### Choosing from your photos (photo point page)

Beside *Add photos*: **Choose from your photos**. It opens the library in a dialog (with the same
tag row to narrow it), photos already at the point left out; tick one or more and *Add to this
point*. Each chosen photo gets `point:<id>` added to its places, exactly as ticking the point in
the photo would.

### Saved data

A photo sidecar gains `tags: []`, an empty default: old sidecars load with no tags and keep their
`schemaVersion`, so this is not a migration (CLAUDE.md, *Conventions*). Nothing else changes.

### Decisions (settled as proposed)

1. Places and tags in one row, replacing the *Where* menu (proposed), or the menu kept for places
   with a separate row of tags.
2. Arranging by tag (proposed: *By year* / *By tag*), or filtering only, always by year.
3. Tags added only in the photo (proposed), or also several at once: select photos on the
   Photos page and *Add a tag*.
4. *Choose from your photos* on photo point pages only (proposed — a point is where old photos
   are pulled in), or back on every page that has *Add photos*.

### Build order

1. Sidecar `tags`, the store's `updatePhoto` carrying them, tag helpers (match, count, group) with
   unit tests.
2. Tags in *Edit photo details*, with suggestions; tags under photos in grids and the dialog.
3. The Photos page's tag row and arrangement; help answer *Where did I put that picture?*.
4. *Choose from your photos* on the photo point page.
5. Sample plan tags (`docs/sample-plan.md`), smoke tests, the Photos help topic.

## Grid and list, and changing several photos at once (built 2026-12-06)

As libraries grow, tagging or placing photos one at a time gets slow, and a grid of pictures is
hard to scan for what's missing (no caption, no date, not placed yet). The user pointed to
WordPress's Media Library, which has a **Grid** and a **List** view and a way to select several
items and act on them together. This takes the parts that fit a landowner's photo library and
leaves the rest (media types, authors, file URLs, *Delete permanently*).


### What it looks like

- **A view switch** beside *Arrange*: **Grid** (as now) and **List**. The choice is remembered
  in the address (`?view=list`), like the filters, so Back returns to it.
- **Grid** stays as it is, plus a **Select** button. Choosing it puts a box on each photo;
  clicking a photo then ticks it instead of opening it. *Done selecting* goes back.
- **List** is a table, one row per photo: a tick box, a small picture, caption, date, where it's
  placed, tags. Clicking the picture or caption opens the photo, as in the grid. The table's tick
  boxes are always there; the one in the heading ticks every photo shown. The year or tag groups
  become headed runs of rows; *Not placed yet* stays first.
- **The selection bar** appears above the photos once one is ticked: *N selected*, then
  **Add a tag**, **Remove a tag**, **Place in…**, and *Select all N* / *Clear*. Each opens a
  small dialog (a tag box with the usual suggestions; the same place list as *Edit photo
  details*), applies to every selected photo, and says what it did ("Added *wildlife* to 6
  photos."). The filters and tabs keep working while photos are selected, so "everything tagged
  creek" is two clicks.
- **Captions and dates** are still changed in the photo, one at a time: they're different on
  every photo.
- **Deleting several** is left out: deleting is permanent and says where each photo is used
  first, which doesn't fit a list of many.
- **Keyboard:** tick boxes are real checkboxes; Space ticks, Shift-click ticks a run.

### Saved data

Nothing new: tags and places are already on each sidecar. A bulk change is a series of the
existing `updatePhoto` writes, one per photo; if one fails, the bar says how many changed and
which didn't, and nothing is rolled back (each photo's file is whole either way).

### Decisions (settled as proposed, 2026-12-06)

1. Both views (proposed), or only *Select* on the grid, no list.
2. Actions in the bar: *Add a tag*, *Remove a tag*, *Place in…* (proposed); also *Take out of a
   place*? Also *Delete*?
3. In the list, sort by column (date, caption) as WordPress does, or keep *Arrange* (by year / by
   tag) for both views (proposed: keep *Arrange*, one way to order things).
4. Remember the chosen view between visits in settings, or only in the address (proposed:
   address only, so every visit starts on the grid).

### Build order

1. Selection state and the bar on the grid (*Select*), with *Add a tag* and *Remove a tag*;
   unit tests for applying a tag to many photos.
2. *Place in…*.
3. The list view and the view switch.
4. Sample plan check, smoke tests, help answer (*Can I tag several photos at once?*), roadmap.

### As built

- **The bar stays in list view** even with nothing ticked ("Tick photos to tag or place several
  at once."): appearing on the first tick moved the rows down under the pointer, so a second
  click landed on the wrong photo. In the grid it appears with *Select*, before any tick.
- **Switching views clears the selection**, so each view starts with nothing ticked.
- **Only photos shown count as selected.** A filter changed after ticking leaves the hidden
  photos out of the count and out of the change.
- **The bar says what happened to every photo**: "Added wildlife to 2 photos. The other one had
  it already."
- Code: `bulkEdit.ts` (what a change does to each photo, Shift ranges, the bar's words, unit
  tested), `SelectionBar.tsx`, `PhotoTable.tsx`, and `PhotoGrid`'s `selection`.
