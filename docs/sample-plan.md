# Sample plan

A filled-in, made-up plan for **development only**: previewing screens in a browser, checking
work in the browser pane, and checking the printed plan (docs/printing.md) against a plan with
every section full. It never ships in the app and is never written to a real plan folder.

## What it is

A complete plan folder, laid out exactly as CLAUDE.md's *Data model* describes, in
`e2e/fixtures/sample-plan/`:

```
e2e/fixtures/sample-plan/
├── groundwork.json
└── properties/sample-property/
    ├── property.json  description.json  values.json  vision.json
    ├── maps.json  zones.json  photo-points.json
    ├── maps/sketch.png
    ├── photos/1952 North gate 7a1c.jpg + 1952 North gate 7a1c.json  … (10 photos)
    ├── goals.json  actions.json  reviews.json  notes.json  contacts.json  references.json
    ├── attachments/2026-09-12 Well water test a1b2.pdf + .json … (3 files)
    └── assessments/forests.json  wildfire.json  wildlife.json  riparian.json  pastures.json  soils.json  water.json  economics.json
```

Because it is an ordinary plan folder, it can also be copied somewhere on disk and chosen in
the desktop app.

The property is fictional: **Madrone Hollow**, 38 acres in the Applegate Valley, Jackson
County, Oregon, with a home site, an irrigated pasture, oak woodland and a seasonal creek,
owned by "Sam and Alex Example" (`hello@example.com`). Answers are plausible, not real.
The photos are flat drawings in the sample map's colors, each marked *SAMPLE*: three photo
points (the North gate, from a 1952 album print through 2019 to after the 2026 thinning; the
Creek crossing, before and after planting; the Pump house, before and after its new roof), an
old orchard print dated only "1975" in the property description, an overstocked fir stand in
the Forests summary and the Mixed conifer zone, the pump house roofing's before and after
(that project's monitoring, watched from the Pump house point, with two visits in its log; the
creek fencing is watched from the Creek crossing point), and a
planted oak browsed above its cage, on a field note. Eight of the ten have tags (old prints,
cattle, oak, creek, erosion, wildlife, …); the pump house pair has none. They are small (about 105 KB together), since the browser stand-in keeps the
whole pretend plan folder in `localStorage`.
Every section the app has is filled in, every assessment that's switched on has answers in
every step, and each new section kind is used at least once (an "Other" write-in, a note, a
fill-in table, written questions, a link to another assessment).

## Loading it

In `npm run dev`, open the app in a plain browser with `?sample` in the address:

```
http://localhost:1420/?sample
```

The browser stand-in (`src/lib/tauri/browserShim.ts`) replaces its pretend plan folder with
the sample, remembers it as the plan folder (so onboarding is skipped), and removes `?sample`
from the address so a reload keeps any edits. Anything already in the browser's pretend plan
is discarded. The loader is only reachable through the shim, which only runs in development
without Tauri — production builds and the desktop app never contain it.

## Keeping it current

- A unit test (`src/lib/tauri/samplePlan.test.ts`) loads the sample through the real store
  into the in-memory adapter and checks every file against its schema and every section comes
  back filled. A schema change that the sample doesn't satisfy fails the test until the
  sample is updated.
- **Each new guideline gets sample answers when it is switched on**, and each new plan
  section (Goals, Priority actions, photo points, …) gets sample content when it is built.
  This is a step in the routine, like adding a smoke test.
