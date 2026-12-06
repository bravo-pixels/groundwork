# Printing the plan

**Status:** designed, spiked and built 2026-10-22 for pp. 1–9 (cover through the assessment
summaries) and the worksheet appendix. Goals, Actions and Monitoring add their print parts when
they're built. Where the build differs from the first design, this file says what was built.

For some course participants Groundwork *is* the plan; there will be no separately kept paper
binder. They still need paper: to put in the binder the course hands out, to take to the field,
to hand to an NRCS or Extension forester, or to keep in case the computer is gone. So printing is
not a late "export" extra — it is how the app's content becomes the binder.

ROADMAP.md had this as one Cross-cutting line, *"PDF export that mirrors the paper plan template,
page for page (for the binder)"*, and CLAUDE.md left the PDF tool open ("likely
`@react-pdf/renderer` or headless print"). This file settles both.

## Recommendation: one print view, printed by the system

Build **one print view** of the plan — an ordinary React route that lays out the plan in the
template's order, styled with a print stylesheet — and send it to the **system print dialog**.

- **Paper and PDF are the same feature.** On macOS the print dialog's *PDF → Save as PDF* turns
  the same pages into a PDF. "PDF export" needs no separate code.
- **No new dependency.** Tauri 2 supports printing from the webview: on macOS it replaces
  `window.print()` with its own webview print command (wry drives `NSPrintOperation` on the
  WKWebView), which needs `core:webview:allow-print` in the capability — see *Spike*. `@react-pdf/renderer` would mean a second, parallel layout of every section in
  its own component language, plus a font-embedding and rich-text-to-PDF converter for TipTap
  HTML — kept in step forever. Rejected.
- **It reuses what exists.** The plan's rich text is already HTML; the serif document styling
  (Source Serif 4, design-notes *Typography*) is already there; PDF maps already render to PNG
  via `src/lib/pdfMap.ts`.
- **Testable where everything else is.** In the browser preview and Playwright, Chromium prints
  the same route (`page.emulateMedia({ media: "print" })`, `page.pdf()`), so the layout can be
  checked against the sample plan without the Tauri webview.

## What the print view is

A route, `/print` (`src/routes/PrintPage.tsx` → `features/export/PrintView.tsx`), inside
`RequirePlanFolder` but outside the sidebar shell, rendering the plan as a document. On screen
it's a page preview — each section a sheet of "paper" (`.plan-paper`: light whatever the app's
theme) — under a toolbar: tick boxes for the sections and for the worksheet appendix, *Back to
your plan*, and **Print…**. In print the toolbar, the title bar and the theme toggle are hidden
(`print:hidden`) and only the sheets remain.

What prints is the page's address: `/print?sections=cover,vision,soils&worksheets=soils`
(`features/export/printSections.ts`, unit-tested). No `sections` means the whole plan — except
the property description when nothing is written in it; no `worksheets` means no appendix.
Ticking a box rewrites the address.

### Order and pages — the template's

Each template page starts on a new sheet (`break-before: page`), in the template's order, with
the template's headings and field labels:

| Template | Printed from |
|---|---|
| p. 1 Cover page | `property.json` · `cover` |
| p. 2 Property information | `property.json` (acreage table, legal description, …) |
| p. 3 Property map and management zones | `maps.json` (each map at most 5 in tall, with its caption, so the first map and a short zones table share the sheet as on the template) + `zones.json` table; with no map, a framed "Insert aerial photo or map" space |
| p. 4 Property description | `description.json` (omitted when all four parts are empty — the section is optional) |
| p. 5 Long-term vision | `vision.json`; Worksheet 1 values as a compact table after it |
| pp. 6–9 Resource assessment summaries | each chosen guideline's summary, in the template's order: date assessed, goals, main findings, the guideline's extra boxes (Soil: map units), follow-up actions. A chosen guideline whose worksheets aren't in Groundwork yet still prints its summary page, blank, for writing in |
| Appendix | each ticked guideline's worksheets as filled in — the paper's tick-box columns (with the worksheet's own column headings), notes under their rows, fill-in tables, written answers, and the review right after the worksheet it reviews |
| p. 10 Major goals and reality check | `goals.json` (built 2026-11-05, `docs/goals.md`): the goals numbered, the reality check; blank, five numbered lines and the questions as prompts |
| pp. 11–12 Priority actions and action plan | `actions.json` (built 2026-11-05): one sheet with the priority actions numbered and their steps beneath; one with the action plan table (description and steps, dates, who, resources and budget); both for actions planned or in progress only, done ones being on p. 13 (since 2026-12-04, `docs/goals.md`, *One list of actions*); blank, five lines and four empty rows. One print choice, *Priority actions* |
| p. 13 Project record | done actions, newest first — built 2026-11-05 (step 2 of `docs/goals.md`); its own print choice, ticked by default, and *Print this section* on the Project record page; blank, five rows to write in |
| pp. 14–15 Project photo monitoring and monitoring information sheet | built 2026-11-05 (step 3 of `docs/goals.md`): for each action in progress, done or with any monitoring, its p. 14 sheet (before/after pair large, dates, photo notes; framed spaces where a photo is missing) and its p. 15 sheet (the log oldest first, then blank rows); with none, one blank pair. Its own print choice, *Project monitoring*, ticked by default, after *Project record* |
| *(app addition)* Annual reviews | built 2026-11-06 (`docs/annual-review.md`): one sheet per review, newest first — date, the year at a glance, maintenance needed, looking back, what's changed, sections looked over, focus for the year ahead, notes. Its own print choice, *Annual reviews*, after *Project monitoring*, ticked by default only when there is a review; nothing prints blank |
| *(app addition)* Field notes | built 2026-11-06 (`docs/field-notes.md`): one section, newest first under year headings — each note's date, places and text, its photos two to a row after it unless section photos are left out. Its own print choice, *Field notes*, after *Annual reviews*, ticked by default only when there is a note |
| *(app addition)* Contacts | built 2026-11-06 (`docs/margin-objects.md`): one table by name — name and kind, role and organization, phone, email, then address, website and notes. Its own print choice, ticked by default only when there is a contact |
| *(app addition)* Attachments | built 2026-11-06 (`docs/margin-objects.md`): a table of title (with notes), category, date, where in the plan, and file name — the files themselves aren't printed. Its own print choice, unticked by default |
| *(app addition)* References and Resources | built 2026-11-06 (`docs/margin-objects.md`): References prints the open sections' links with their addresses written out; Resources prints the bibliography and the cited OSU publications. Each its own print choice, unticked by default — they're long |
| Photo monitoring | **Photo points** (built 2026-10-26, `docs/photos.md`): one sheet each — how to find the spot, the compared before/after pair large, with more than two, the whole timeline three to a row; with no points, one blank sheet with framed spaces to paste photos in. A print choice of its own, ticked by default when the plan has any points. Goals and Priority actions print before it once built; an action's own before/after pair comes with Actions |
| *(app addition)* photos in a section | the photos placed in the description, a zone or an assessment summary print at the end of that section, two to a row, with dates and captions. *Photos at the end of each section* (on by default; `photos=none` in the address) leaves them out to save ink |

"Page for page" means **the template's page order and page starts**, not fixed page sizes: a long
vision flows onto a second sheet rather than being cut off. That is what a binder needs — a
section can be reprinted and swapped in without disturbing the others.

### Every sheet says what it is

- `document.title` is set to "<Property name> — Land Steward Property Management Plan", so the
  print dialog's own *Print headers and footers* option (and the saved PDF's file name) carry it.
  WebKit does not support CSS page-margin boxes, so the app can't draw its own page numbers
  reliably; the dialog's footer does it.
- Each section's first sheet starts with a running line: *<Property> · Land Steward Property
  Management Plan* and *Printed October 22, 2026 from Groundwork*. When a reprinted section goes
  into the binder, the newer sheet is obvious.

### Print styling

- Letter, portrait, ~0.75 in margins (`@page`); Source Serif 4 for content, Inter for labels,
  as on screen. Black on white — the sage/clay palette prints as greys or not at all; no
  backgrounds (they're off by default in print dialogs anyway).
- Tables and list items avoid splitting across sheets (`break-inside: avoid`); headings never
  end a sheet (`break-after: avoid`).
- External links print with their address after the text, since paper can't be clicked.
- Common ligatures are off in print (*Spike*, finding 3).
- Blank fields print as writing lines (`WritingLines`); empty lists as numbered lines; an empty
  rich-text box as its prompt plus lines; unanswered worksheet rows and values as empty tick boxes.
- Saved rich text is passed back through TipTap's own schema (`printableHtml`) before it's shown,
  so nothing the editor wouldn't write — a script, an event attribute from a hand-edited file —
  reaches the page.
- All of it in `src/styles/globals.css` under `@media print` and Tailwind's `print:` variant —
  no new CSS files (CLAUDE.md *UI conventions*).

### Each section owns its print part

`src/features/export/` holds the print view and the shared pieces (`PrintSheet`, `PrintField`,
`PrintHeading`, `PrintList`, `PrintRichText`, `PrintCheckbox`, `WritingLines`). Each section's
printed form is a component in its own feature folder — `property/CoverPrint`,
`property/PropertyInfoPrint`, `map/MapsPrint`, `description/DescriptionPrint`,
`vision/VisionPrint` (with `values/ValuesPrint`), `assessments/SummaryPrint` and
`assessments/WorksheetsPrint` — given the same store data its screen reads. When Goals, Actions and Monitoring are built, each adds its
print component in the same change — the same rule as "new sections get sample content".

### Where you print from

- A small print link sits at the top right of every page in the shell (`AppShell`, from
  `printLinkFor`): *Print plan* on Overview; *Print this section* on a section's page (the
  property page prints the cover and property information; values print with the vision);
  *Print this assessment* on an assessment (its summary and worksheets); *Print assessment
  summaries* on the assessments page. Covers "I just updated my vision; reprint that page."
- **File → Print…** (⌘P) in the app menu opens the whole-plan print view, or prints from it if
  it's already open. Built with Tauri's menu API from TypeScript (`src/lib/tauri/appMenu.ts`) —
  no Rust, and no capability change (`core:default` covers the menu). Desktop app only; a
  browser has its own ⌘P.

### Not stored

Printing writes nothing to the plan folder; the choice lives only in the address. Nothing new
in the data model; no migration.

## Decisions

Settled 2026-10-22 — each as proposed.

1. **Assessment worksheets.** The template prints only each guideline's *summary* (pp. 6–9).
   But when the app replaces the binder, the filled-in worksheets (every item's answer and note,
   and the Review step) only exist in the app.
   - **Decided:** summaries in the plan by default; each guideline's worksheets offered as an
     optional **appendix** (a checkbox per guideline), printed after the plan.
   - *Alternative:* summaries only, as the template.
2. **Empty fields.**
   - **Decided:** blank fields print as the template's labelled box with writing lines, so a
     printed plan can be filled in by hand in the field (e.g. "Date assessed ____").
   - *Alternative:* leave empty fields out entirely for a shorter document.
3. **When to build it.**
   - **Decided:** now, before Goals and Priority actions — for the sections already built
     (pp. 1–9), since participants are using the app as their plan today. Goals, Actions and
     Monitoring then each add their print part as they are built.
   - *Alternative:* after Goals and Actions, so the first print covers the whole template.
4. **⌘P / File → Print menu.** First thought to need a small Rust change; built in
   TypeScript instead (see *Where you print from*).
   - **Decided:** yes — it's what Mac users reach for.
   - *Alternative:* in-app links only; no Rust.

## Spike — done 2026-10-22

A throwaway test page in `npm run app:dev` (cover, a vision long enough for three sheets, a
values table, the sample PNG map, a vector PDF map through pdf.js), printed with *Save as PDF*.
It works; the approach stands.

**Confirmed**

- `window.print()` opens the macOS print dialog. On macOS Tauri replaces `window.print` with
  its own `plugin:webview|print` command, which needs **`core:webview:allow-print`** in
  `src-tauri/capabilities/default.json` — not in `core:default`. Tauri ignores errors from the
  native print call, so a failure there would be silent. No wrapper or Rust is needed for
  printing itself; in the browser preview `window.print()` is Chromium's own.
- `break-before: page` on each sheet and `break-inside: avoid` on a table are honoured; long
  text flows onto following sheets. Letter size from `@page`.
- Inter and Source Serif 4 are embedded (subset) in the PDF.
- Dark mode does not leak: the app was dark, the print was black on white.
- `document.title` becomes the suggested PDF file name ("Sample Acres — Land Steward Property
  Management Plan.pdf"); the PDF's Creator is "Groundwork".
- Maps print sharp: the pdf.js render (1600 px wide) comes out at ~229 ppi at full width; the
  sample PNG at ~143 ppi.

**To handle in the real build**

1. **App chrome prints.** The fixed title bar's border and the theme toggle (rendered above
   the routes) appeared at the top of sheet 1. The print view's sheets must be the only thing
   printed: `print:hidden` on TitleBar and ThemeToggle (and anything else fixed).
2. **A tall map strands its heading.** The PDF map (portrait, full width) was taller than the
   space left under its heading, so `break-inside: avoid` pushed the figure to the next sheet
   and left the heading alone. Cap a map's printed height so heading + map + caption fit one
   sheet (`max-height` ≈ 8 in, `object-fit: contain`), and keep each heading with what follows.
3. **Ligatures break copied text.** In the saved PDF, Source Serif's "fi" ligature extracts as
   "F" ("Frewood"), so searching or copying text from the PDF fails on those words. Turn common
   ligatures off for print (`font-variant-ligatures: no-common-ligatures`).

Not yet checked: the print dialog's own header/footer page numbers.

All three are handled in the build: `print:hidden` on TitleBar and ThemeToggle; maps capped at
5 in (the sample's landscape map at full width otherwise pushed the zones table's last row onto
a sheet of its own); ligatures off in `@media print`.

## Build notes — 2026-10-22

- **Lists in plan text had no markers** — on screen too. Tailwind's base styles strip them and
  `.plan-prose` didn't put them back, so a bulleted vision showed (and printed) as indented
  paragraphs. Fixed in `.plan-prose` for both the editors and the print view.
- **Checked in Chromium**, with the sample plan: the smoke test *"the whole plan prints…"* ends
  with `page.pdf()`, saved with the test results (`test-results/…/plan.pdf`) for looking over —
  14 Letter pages for the sample's 10 sections plus the Soil appendix, both typefaces embedded,
  "firewood" searchable. The macOS app's own print path (WebKit) was proved by the spike, not
  re-run on the built view.
- The values table first moved whole to the sheet after a long vision. Changed 2026-12-03: it may
  split between rows (*Page breaks*).

## Page breaks — 2026-12-03

A plan saved as PDF from the app had photos cut across two pages and large gaps. The earlier layout
checks used Chromium; the app prints with WebKit, which doesn't break pages well inside flex
and grid layouts. Reproduced by printing the sample plan, with extra photos, through a bare
`WKWebView`.

- Anything that can run past one sheet is laid out in plain blocks (`space-y-*`), not flex or grid.
- Photos print in rows (`photos/PhotoRows`). Each row is its own `break-inside: avoid` block of inline
  blocks, and the heading sits inside the first row's block. (With a grid inside the row, WebKit
  left gaps in the middle of captions.)
- Only small things stay whole: a row, a list item, a field, a picture with its caption. Long
  tables, timeline groups and long field notes may run on, so they don't leave a gap behind them.
- WebKit ignores `break-after: avoid` in places; to keep things together, wrap them in one
  `break-inside: avoid` block.
- `min-h-screen` is off in print.

## Roadmap changes (made)

Replace the Cross-cutting line *"PDF export that mirrors the paper plan template, page for page"*
with:

- Print the plan in the template's order and page starts, from a print view; *Save as PDF*
  through the system print dialog. Design: `docs/printing.md`
  - whole plan or chosen sections; *Print this section* on each section page
  - worksheet appendix per guideline
  - File → Print… (⌘P)
  - each later section (Goals, Actions, Monitoring) prints from the change that builds it

and in CLAUDE.md's tech stack: **PDF export:** the print view + the system print dialog's
*Save as PDF* — no PDF library.

The v1.2 *Shareable read-only export (single-file HTML)* stays separate; it can reuse the
print view's components later.
