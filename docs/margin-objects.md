# Contacts, references, attachments and program resources

**Status:** designed 2026-11-06. All decisions are settled: the strategy questions by the user's
answers (*Settled so far*), and the rest as proposed. **Step 1, Contacts, built** 2026-11-06. As
built: the four pages sit under a thin divider in the sidebar rather than a heading, until the
tidy; phone and email links needed `mailto:` and `tel:` added to the opener's allowed links
(`src-tauri/capabilities/default.json`); deleting a contact takes it off any actions; the search
matches a phone number typed without its dashes; `ExternalLink` moved to `src/components/`.
**Step 2, References and Resources, built** 2026-11-06. As built: your own references belong to
*Your plan*, a guideline, or *General* (the groups References shows); program-link changes are
keyed by the original URL, and Resources entries by `bibliography:<id>`, so a reading with no link
can be given one; the eight guidelines' citations and the cited OSU publications are worked out
from the guideline canon, not transcribed again; the canon was checked by the user (review sheet).
**Step 3, Attachments, built** 2026-11-06. As built: files are copied into the plan folder (the
user confirmed copying, not linking); **Open in its app** is allowed only for files inside an
`attachments` folder (`opener:allow-open-path` scoped to `**/attachments/*` — the plan folder
is chosen at run time, so a static scope can't name it) and **Show in Finder** uses
`opener:allow-reveal-item-in-dir`; neither needed Rust code. PDF text is capped at 200,000
characters per file; a match found only inside a PDF shows its line. pdf.js moved to
`src/lib/pdfjs.ts`, shared with PDF maps. All four margin pages are built; the sidebar tidy is next. The sidebar tidy comes after these four pages, with its own design.

ROADMAP.md, v1.0 *Margin objects*: contacts (people, roles, phone/email, notes, linkable to plan
items), attachments (files with categories, linkable), references (URLs with descriptions,
linkable), and program resources ("shipped list of OSU Land Steward guides and standard tools,
saveable to personal references"). CLAUDE.md already names the files and nouns: `contacts.json`,
`references.json`, `attachments/<uuid>.<ext>` + a sidecar `.json`, and `Contact`, `Reference` and
`Attachment`.

The paper template has none of these pages. EM 9335 suggests the plan as a three-ring binder that
is "a great tool for organizing business records" (p. 2). These pages are the binder's back
pockets.

## Settled so far (2026-11-06, the user's answers)

1. **References are links; Resources are a bibliography.**
   - *References* holds every working link, grouped by plan section: each guideline's references,
     videos and related guidelines, plus EM 9335's resources. Your own links are added alongside,
     and each group links back to its section.
   - *Resources* is a formal bibliography of the program's own publications: EM 9335, the plan
     template, the eight guidelines and the weekly course readings.
   - Links can be added, corrected or retired as they go dead or move (the user's addition). See
     *References*.
2. **About step:** each guideline's About keeps the link to the guideline itself. Its long lists
   are replaced by "12 references and 4 videos — see them in References", which opens References
   at that guideline.
3. **Attachments search** covers the title, category, notes and file name, plus the text inside
   PDFs. The text is read once with pdf.js, which is already in the app, and saved in the sidecar.
4. **Contacts link to actions.** "Who will do it" can pick a contact, and each contact card lists
   their actions.

## Sidebar

The four pages go after Annual review, as the binder's back pockets, under a quiet heading (the
sidebar tidy will regroup everything):

```
… Photos · Field notes · Annual review
Contacts · References · Attachments · Resources
```

None of them gets a status marker: they're never "done".

---

## Contacts (`/contacts`)

### What it looks like

- **Search** at the top. It matches every word typed in any field: name, organization, role,
  phone, email, address, notes. It ignores case and accents, as field notes do. "nrcs", "forester"
  and "541 899" all find people.
- **Contact cards in a grid** (two or three across, one on a narrow window), sorted by name.
  - Each card shows the name, the role and organization, phone and email as links (`tel:`,
    `mailto:`, opened by the system), and the first line of the notes.
  - Under those, "On: Release the big oaks…", the actions this contact is on.
- **Add a contact** opens a blank card to fill in. **Edit** opens a card in place. Delete is in
  the edit view.
- The fields:
  - **Name** (required)
  - **Organization** (*Jackson SWCD*)
  - **Role** (*District conservationist*)
  - **Phone**
  - **Email**
  - **Address** (more than one line)
  - **Website**
  - **Notes** (plain text)
  - **Kind** (Decision C1)
- **Filter by kind** beside the search box.

### Links to the plan

- **Priority actions:** "Who will do it" gains a contact picker beside the text box. Choosing a
  contact adds its id to `contactIds`, and the text stays editable ("Me, with Dale from SWCD").
  The action page shows each linked contact's name, phone and email.
- **Contact card:** lists every action whose `contactIds` include it, each a link.

### Data

```jsonc
// properties/<id>/contacts.json — sorted by name
{
  "schemaVersion": 1,
  "contacts": [
    { "id": "…", "name": "Dale Example", "organization": "Jackson SWCD", "role": "District conservationist",
      "kind": "agency", "phone": "541-555-0100", "email": "dale@example.org", "address": "",
      "website": "", "notes": "Cost-share for the creek fence; best reached mornings.",
      "createdAt": "…", "updatedAt": "…" }
  ],
  "updatedAt": "…"
}
```

`actions.json` gains `contactIds: []` on each action. It's additive, with an empty default, so
there's no migration.

---

## References (`/references`)

### What it looks like

- **Search** across title, source and note, every word, as above. A **section filter** sits
  beside it.
- **Groups in the plan's order**, each headed with its section's name and a link back to it:
  - **Your plan** — EM 9335's resources (map tutorials, Landmapper, PNW 581, the photo point
    guide), with links to Property, Map and Photos.
  - **Each chosen guideline**, in template order. Each heading links back: "Wildlife habitat —
    About this guideline". Its references, videos and related guidelines appear as small
    sub-groups.
  - **Guidelines not chosen**, folded away under one line ("3 more guidelines").
  - **General**, for your own links that aren't about one section.
- Each link shows its title as an outside link, then its source, then a mark (Decision R2):
  - *from the program*
  - *yours*
  - *you changed this link*
- **Add a reference**, in any group: title, URL (optional, since a book has none), source, note,
  and the section it belongs to.
- **Changing a program link** (the user's request), with **Edit** on any link:
  - **Correct it.** Change the URL or title, for when a link moved or was renamed. The changed
    link is used everywhere: References and the About step's count.
  - **Retire it.** Mark it no longer working. It drops to a folded "Retired links" line in its
    group, so it's never silently gone, and can be restored.
  - **Restore the original.** Undo a correction or a retirement.
- The program's own text is never edited. Your changes are kept in your plan folder.
  docs/sources.md and the dead-links policy are unchanged: the shipped canon keeps a dead link
  until a release replaces it.

### Data

```jsonc
// properties/<id>/references.json
{
  "schemaVersion": 1,
  "references": [            // your own links
    { "id": "…", "section": "assessment:wildlife",   // a place string, or "general"
      "title": "Xerces Society: Pollinator plant lists", "url": "https://…", "source": "Xerces Society",
      "note": "", "createdAt": "…", "updatedAt": "…" }
  ],
  "programLinks": [          // your changes to program links, keyed by the program's original URL
    { "of": "https://www.nfpa.org/…ReducingWildfireRisksHIZ.ashx?la=en",
      "url": "https://www.nfpa.org/…/new-location", "title": null, "retired": false, "updatedAt": "…" }
  ],
  "updatedAt": "…"
}
```

- A program link is identified by the section it's in and its original URL. If a later release
  fixes that link itself, your change to the old URL no longer matches anything and quietly stops
  applying (the program's fix wins).
- **EM 9335's resources** become a small canon file, `program-resources/plan-resources.json`,
  transcribed from p. 6.

### The About step

"References: 12 · Videos: 4 · Related guidelines: 3 — **see them in References**" links to
`/references?section=assessment:wildlife`. The guideline's own link stays.

---

## Attachments (`/attachments`)

### What it looks like

- **Search** (as above, plus the text inside PDFs), a **category filter**, and a **Grid / List**
  switch, which is remembered (Decision A4).
  - **Grid:** cards with a thumbnail (an image, or a PDF's first page drawn with pdf.js, or a
    file-type icon), the title, category and date.
  - **List:** a table of title, category, date, size and the places it's linked to. It can be
    sorted by title or date.
  - When a search matches inside a PDF, the card shows the matching line ("…nitrate 2.1 mg/L…").
- **Add files** (one or many). The title comes from the file name, the date is today, the
  category is *Other*, and you correct them after.
- **Opening a file** (Decision A2): PDFs and images open in a viewer inside the app (the same
  pdf.js viewer as maps). Every file also has **Open in its app** and **Show in Finder**.
- **Details**: title, category (Decision A1), date (a plan date), notes, and the places it's linked
  to. Places use the photo vocabulary: zones, guidelines, actions, field notes, the description.
  **Delete** removes the file and its sidecar.
- **Elsewhere:** an action's page, an assessment Summary and a field note list their attachments
  in a small *Attachments* list, with **Attach a file**.

### Data

As CLAUDE.md lays out, each file is stored with its sidecar, never renamed, and readable in Finder:

```
attachments/
  2026-09-12 Well water test a1b2.pdf
  2026-09-12 Well water test a1b2.json
```

```jsonc
// the sidecar
{ "schemaVersion": 1, "id": "…", "file": "2026-09-12 Well water test a1b2.pdf",
  "title": "Well water test", "category": "reports", "date": { "year": 2026, "month": 9, "day": 12 },
  "notes": "", "places": ["action:action-well-test", "assessment:water"],
  "originalName": "Lab results 0912.pdf", "size": 184233, "type": "application/pdf",
  "text": "…the PDF's text, for search; empty for other files…", "addedAt": "…" }
```

- Files are named like photos (`<date> <title> <id4>.<ext>`). CLAUDE.md's layout says `<uuid>`;
  a readable name keeps the folder recognizable in Finder. If Decision A3 settles it, CLAUDE.md
  is updated to match.
- The file types accepted are PDF, images, Office documents, spreadsheets, text and CSV. Other
  types are refused with a reason.
- Writes go through the storage adapter, binary first, then the sidecar, as photos do.

---

## Resources (`/resources`) — the bibliography

### What it looks like

A bibliography page, read-only, in citation style, grouped:

1. **The plan:** EM 9335, *From Vision to Reality* (2021), and the Property Management Plan
   Template.
2. **Rural Resource Guidelines:** the eight, in template order, each with its full citation:
   authors, year, title, series number, OSU Extension, and a link to the catalog. Each also has a
   link to its assessment in Groundwork.
3. **Course readings**, by week from the 2026–27 syllabus. Examples: Leopold, *The Land Ethic*;
   Kimmerer, *Skywoman Falling*; Altman and Stephens, *Land Manager's Guide to Oak*; the oak and
   pasture guides. Each gets its full citation and a link where one exists publicly.
4. **Other OSU publications** cited inside the guidelines (EM 9184, PNW 581 and the like), each
   with a link to where References lists it.

- A **search** box, and **Copy citation** on each entry.
- Like References, each entry can be corrected or retired when a link moves (the same
  `programLinks` overrides). The bibliography itself is shipped canon:
  `program-resources/bibliography.json`, transcribed from the publications' own title pages. The
  readings are cited but not copied: no course PDFs are shipped (copyright).

---

## Print

| Section | Prints | Default |
|---|---|---|
| Contacts | one sheet, a table of name, role and organization, phone, email | ticked once there's a contact |
| References | grouped as on screen, title, source and URL in full | off (it's long) |
| Attachments | a list of title, category, date, places and file name. The files themselves aren't printed | off |
| Resources | the bibliography | off |

All four come after Field notes.

## Sample plan

- **Contacts:** five — the SWCD conservationist (on the creek fence action), a consulting
  forester (on the oak release), the well-test lab, a neighbor, and the OSU Extension agent.
- **References:** two of your own, one program link corrected and one retired.
- **Attachments:** three — the well test PDF (with text, so "nitrate" finds it), a deed PDF and a
  survey image — drawn and marked *SAMPLE*, as the photos are.

## Build order

Each step is released on its own:

1. **Contacts**, with "Who will do it" — v0.6.0.
2. **References** and **Resources**, together, since they share the program-link overrides and
   the canon work — v0.7.0. This is the larger canon step: plan-resources.json, bibliography.json
   transcribed from the course folder, and the About step change.
3. **Attachments** — v0.8.0.
4. **The sidebar tidy**, designed after these.

## Decisions (settled 2026-11-06, all as proposed)

**Contacts**

- **C1. Kind.** *Proposed:* one optional kind from a short list: *Agency or program* (SWCD,
  NRCS, ODF, OSU Extension), *Professional or contractor*, *Neighbor*, *Family*, *Other*. It is
  used for the filter and printed beside the name. *Alternative:* no kinds, search only.
- **C2. Order.** *Proposed:* by name, A–Z. *Alternative:* by kind, then name.

**References**

- **R1. Program links shown.** *Proposed:* all chosen guidelines open, and unchosen ones folded
  away. *Alternative:* chosen guidelines only.
- **R2. Marking where a link came from.** *Proposed:* a quiet mark, *program*, *yours* or
  *changed*. *Alternative:* none, all links look alike.
- **R3. Your links' sections.** *Proposed:* any section of the plan, or General. *Alternative:*
  General only.

**Attachments**

- **A1. Categories.** *Proposed:* *Deeds and legal*, *Maps and surveys*, *Permits and
  agreements* (cost-share contracts included), *Reports and tests*, *Receipts and records*,
  *Correspondence*, *Other*. *Alternative:* free-text tags.
- **A2. Opening files.** *Proposed:* PDFs and images in the app. **Open in its app** and **Show in
  Finder** for everything need two small additions to the app's permissions
  (`opener:allow-open-path` and `opener:allow-reveal-item-in-dir`, scoped to the plan folder).
  That is a Tauri configuration change, not new Rust code. *Alternative:* in-app viewing only, and
  other files opened from Finder by hand.
- **A3. File names.** *Proposed:* readable, like photos (`2026-09-12 Well water test a1b2.pdf`),
  never renamed, with CLAUDE.md updated. *Alternative:* `<uuid>.<ext>`, as CLAUDE.md says now.
- **A4. Grid or list.** *Proposed:* grid by default, and the switch is remembered on this computer
  (a per-viewer setting, not in the plan folder). *Alternative:* list by default.
- **A5. Size limit.** *Proposed:* none enforced, but a warning over 50 MB ("This will make your
  plan folder larger to sync"). *Alternative:* a hard limit.

**All four**

- **G1. Print.** *Proposed:* as in *Print* above. *Alternative:* none of them printed.
- **G2. Release.** *Proposed:* three releases, in the *Build order* above.
