# Roadmap

This file is the single source of truth for what belongs in Groundwork and when. If a feature is not on this list, it is not being built. To add something, edit this file first, then write the code.

## v0.x — Walking skeleton

The bare minimum needed to prove the architecture works end-to-end. Not intended for real users.

- [x] Tauri + React + TypeScript + Tailwind + shadcn/ui project scaffold
- [x] Storage adapter interface + `FolderAdapter` implementation
- [x] User picks a plan folder on first launch; folder path persists
- [x] Create a property, save it, reload the app, see it again (via Vision's implicit
      property — the real property-creation form is separate, under v1.0)
- [x] A single feature (Vision) working end-to-end, as a template for the rest
- [x] Tighten the `fs` capability scope from unrestricted (`{"path": "**"}`) down to just
      the picked plan folder plus the app config directory, using Tauri's runtime scope
      APIs (adding/removing scope entries as the plan folder changes) instead of a
      static capability grant.

## v1.0 — MVP

A course participant can complete their entire plan in Groundwork. Released as 1.0.0, on macOS.

The plan's structure follows EM 9335, *From Vision to Reality: Creating a Land Steward
Property Management Plan*, and the 15-page Land Steward Property Management Plan Template
(see `docs/sources.md`). Fields match the template unless noted; where each one is stored is
mapped in `docs/plan-template-mapping.md`. The app's sections, in plan order:
**Your property → Your vision → Resource assessments → Your plan → Monitoring.**

### Property and setup

- [x] Property cover: name, address, county, acreage, zoning, special assessments, notes
- [x] Multiple properties supported in the data layer (unused: the app has one folder per plan)
- [x] Your plans: a list of plan folders in Settings, with *Start a new plan*, *Open a plan folder*
      and restored backups added to the list. Design: `docs/plans.md`
- [x] First-launch onboarding: pick a plan folder, create your first property
- [x] Cover page fields from the template: owner name, mailing address, email, plan date
- [x] Property information fields from the template: legal description (township, range,
      section, tax lot), location (watershed or community), fire protection district, and
      acreage broken down by home site / irrigated / non-irrigated / forest or woodland /
      oak habitats / other, with a total

### Your property

- [x] Property description (optional section), four rich-text parts: background and history,
      terrain and topography, current uses, landscape context. The template's page 4 prompts
      are shifted one box down; use each prompt with its correct heading.
- [x] Zones: named, ordered list with acres and description/main uses/notes (no interactive map yet)
- [x] Uploaded maps — PNG, JPEG or PDF (showing a chosen page), as many as are useful
      (different sources, overlays), each with its own caption, in a chosen order; one zones
      list covers them all
- [x] Acreage from zones: each zone can have a land type, and the Property page can add up its
      acreage lines from the zones. Design: `docs/zone-acreage.md`

### Your vision

- [x] Stewardship values worksheet (Worksheet 1 from EM 9335): the 17 listed topics, each rated
      very important / somewhat important / not important / undecided (unanswered is distinct
      from undecided), plus up to four "Other" write-in topics
- [x] Vision statement (rich text)
- [x] Values worksheet answers shown alongside the vision editor

### Resource assessments

- [x] User chooses which of the eight guidelines apply to their land; only those appear
- [x] Shared assessment page for every guideline, in its own steps: About (summary in
      Groundwork's words + link to the publication + its references), Worksheet 1, Review
      (prioritized concerns, overall condition, topics to investigate), Worksheet 2, Summary
      for your plan. Design: `docs/assessments.md`
- [x] Digitized assessment worksheets per guideline — condition of the resource, and (where the
      guideline has one) evaluation of management activities, with a note on every item.
      Worksheet content is shipped program canon in `program-resources/assessments/`,
      transcribed from the guideline publications.
  - [x] Forests and Woodlands (EM 9245)
  - [x] Home Ignition Zone — wildfire (EM 9247)
  - [x] Wildlife Habitat (EM 9250)
  - [x] Streams and Riparian Areas (EM 9244)
  - [x] Water Systems (EM 9243)
  - [x] Soil (EM 9304)
  - [x] Pastures (EM 9303)
  - [x] Economics and Enterprise (EM 9315)
- [x] Assessment summary per guideline (the plan's three boxes): goals for the resource; main
      findings (resource concerns, healthy conditions, other results — one box, as on paper);
      potential follow-up actions; date assessed. Soils adds a fourth box: major soil map
      units from the Web Soil Survey.
- [x] Promote an assessment's goal or follow-up action into a major goal or priority action;
      a promoted follow-up shows its action's status (completion is tracked on the action, not
      the follow-up)

### Your plan

Design: `docs/goals.md` (settled 2026-11-05). Built in three releases: goals and planned
actions (v0.3.0), then the project record (v0.3.1), then monitoring (v0.3.2).

- [x] Major goals (3–5), each optionally tagged with one or more categories: quality of life /
      natural resources / production-economic
- [x] Reality check: one free-text box, with the template's questions shown as prompts
- [x] Priority actions (1–5): specific, measurable, time-bound, linked to the goal(s) they serve
- [x] Each priority action is one record that carries through three stages (ad-hoc projects
      that weren't priority actions use the same record):
  - [x] Planned — the priority action plan: project description, numbered steps (checkable),
        start date, target end date, who will do it, resources needed, budget, status
  - [x] Done — actual start/end dates, cost, notes; the template's project record is the list
        of these
  - [x] Monitored — before/after photos with dates, and a monitoring log (date monitored,
        notes, follow-up/maintenance needed), per the template's photo monitoring page and
        project monitoring information sheet

### Monitoring

Photos were built first (v0.2.7), before Streams, Wildfire and Goals: other sections use them,
and Priority actions' *Monitored* stage (v0.3.2) builds on them. Design: `docs/photos.md`.

- [x] Photo points: named point with marker/landmark description, dated repeat photos
      (historical ones included), side-by-side before/after comparison, optionally tied to a
      project (map placement waits for v1.1)
- [x] Photos attachable to any section: first Property description, assessment Summaries and
      zones; Priority actions when built
- [x] Photo points and section photos print
- [x] Photo point timelines: every photo labelled by time since the first, Before and After buttons,
      *Replace* and *Take out*; each zone page shows its points' timelines and adds new ones.
      Design: `docs/photos.md`, *Photo point timelines*
- [x] New photo points made on an action's page, optionally from the action's own photos
      (replaced by *Simpler photos*: points are made on the Photos page)
- [x] Simpler photos: one *Add photos* per page, every other change made in the photo, photo
      points made only on the Photos page, and an action's before and after taken from its
      photo point (a migration turns existing marks into points). Design: `docs/photos.md`,
      *Simpler photos*
- [x] Photo tags: tags typed on a photo filter and arrange the Photos page, in one row with
      places; *Choose from your photos* on a photo point's page. Design: `docs/photos.md`,
      *Tags, and choosing from your photos*
- [x] Grid and list views of the Photos page, and several photos tagged or placed at once.
      Design: `docs/photos.md`, *Grid and list, and changing several photos at once*
- [x] General monitoring notes with dates and optional photos, for observations not tied to
      a project. Design: `docs/field-notes.md`
- [x] Annual review (lightweight yearly checkpoint; prompt a fuller plan update every five years).
      Design: `docs/annual-review.md`

### Margin objects

Design: `docs/margin-objects.md` (2026-11-06). Built in three releases — contacts, then
references and program resources together, then attachments — before the sidebar tidy.

- [x] Contacts (people, roles, phone/email, notes, linkable to plan items)
- [x] Attachments (files with categories, linkable to plan items)
- [x] References (URLs with descriptions, linkable to plan items)
- [x] Program resources: shipped list of OSU Land Steward guides and standard tools, saveable to personal references

### Views

- [x] Overview — the page the app opens on: cover strip with a map thumbnail, vision excerpt,
      each section's progress with a Continue link, and the follow-up actions gathered so far.
      Design: `docs/overview.md`
- [x] Sidebar shows which parts are not started, started or done (same rules as Overview)
- [x] Sidebar grouped by the paper plan's sections, once Goals and Actions add more of them. Design:
      `docs/sidebar.md`
- [x] Timeline of upcoming actions, season by season. Design: `docs/timeline.md`
- [x] Related items: zone pages gather everything that names a zone, and goals list their
      actions; the other screens already show theirs. Design: `docs/related-items.md`

### Cross-cutting

- [x] Rich text editing (TipTap) for the plan's prose — vision, description, assessment
      summaries, action descriptions and resources. Short notes that print in table columns
      (project record, monitoring) are plain text on purpose (`docs/goals.md`)
- [x] Print the plan — for many participants Groundwork *is* the binder. A print view in the
      template's order and page starts, sent to the system print dialog (which also does
      *Save as PDF* — no PDF library). Blank fields print as labelled writing lines.
      Design: `docs/printing.md`. Built for every page of the template, pp. 1–15.
  - [x] Whole plan or chosen sections; *Print this section* on each section page; Print plan
        on Overview
  - [x] Optional appendix: each guideline's filled-in worksheets
  - [x] File → Print… (⌘P) in the app menu
  - [x] Goals, Actions and Monitoring each print from the change that builds them
- [x] Export entire plan folder as `.zip` backup. Design: `docs/backup.md`
- [x] Import from `.zip`, always into a new folder
- [x] Settings page: appearance, your plans, backups and about, replacing the sidebar switcher.
      Design: `docs/settings.md`
- [x] Menu order: reorder the sidebar by dragging in Settings, with a reset to the usual order.
      Design: `docs/sidebar.md`, *Your own order*
- [x] Turn off the section progress markers in Settings, once the plan is filled in.
      Design: `docs/overview.md`, *Turning them off*

## Releasing — on the maintainer's Mac

Real data in the installed app while development continues; versions 0.2.0–0.15.x were the
beta. Design: `docs/releasing.md`.

- [x] Development builds use their own app id and plan folder; `npm run tauri dev` under the
      installed app's id refuses to start
- [x] `npm run release`: checks, version bump, build, plan-folder backup, install to
      `/Applications`, tag and push
- [x] Running version shown in the sidebar
- [x] Each release saves a sample-plan snapshot that later code must still open
- [x] First install checked by hand before real data goes in
- [x] Migration system (from v1.2) before the first change that renames, removes or retypes
      saved data. Design: `docs/migrations.md`; first migration drops goal categories

## Windows and Linux — after v1.0

Plan and decisions: `docs/going-public.md` (the order) and `docs/windows-and-linux.md` (the details).

- [x] Permission to publish the program materials, in writing, before the repo goes public
- [x] Public repo
- [x] Windows and Linux builds in GitHub Actions
- [x] Title bar, menu and wording for Windows and Linux
- [x] Help: one Help page inside the app, with short topics on the ideas no single page explains
      (how the sections connect, where the plan is saved, backups, printing). Design: `docs/help.md`
- [x] Tested by hand on Windows and Linux, printing first
- [x] Auto-updater, in the first public release
- [ ] A problem log on the landowner's computer, to attach to a report. Design: `docs/logging.md`
- [ ] First public release
- [ ] Signed Windows builds

## v1.1 — Real mapping and monitoring

- [ ] Interactive map with NAIP aerial imagery (add the tile host to `img-src` in the content
      security policy, `src-tauri/tauri.conf.json`)
- [ ] Zone drawing (polygons) on the map
- [ ] Zone colors, chosen from a palette added to `docs/design-notes.md`, for drawing zones on the map
- [ ] Landmarks (points on the map: well, gate, spring, hazard, etc.)
- [ ] Photo points placed on the map
- [ ] Location-tagged photos where the OS provides it
- [x] Signed macOS builds — Developer ID + notarization in `npm run release`, since v0.2.8.
      Design: `docs/signing.md`

## v1.2 — Living plan

- [x] *Remind me* on actions, photo points and upkeep, shown in the app when their season comes
      (the annual review already is). In the app, not as system notifications.
      Design: `docs/reminders.md`; shipped in v0.12.0
- [x] *Add to calendar*: save the plan's upcoming dates and reminders as one calendar file,
      from the Timeline (`docs/reminders.md`, Decision 2). Design: `docs/calendar.md`; shipped in v0.14.0
- [ ] Shareable read-only export (single-file HTML that opens in any browser)
- [x] Migration system for future schema changes (`docs/migrations.md`)

## v2 and beyond — subject to real demand

- [ ] Mobile builds (iOS via App Store, Android via Play Store or direct APK)
- [ ] Rich text upgrade for notes if plain rich text proves insufficient
- [ ] Import of soil survey or parcel data by location
- [ ] Integration with cost-share program requirements (NRCS, etc.)
- [ ] Anything the community asks for

## Explicit non-goals

Not in scope, and unlikely to become in scope:

- Multi-user editing, cohorts, or instructor features
- Cloud-hosted service or account system
- Livestock, equipment, inventory, or general farm management
- Full GIS analysis
- AI-generated planning advice
- Marketplace, social features, or public directory of plans
