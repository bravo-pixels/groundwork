# Source documents

Groundwork digitizes the OSU Extension Land Steward program's paper materials. This file
records where each piece of program content came from, and how source documents get
from the course folder into the app.

## Where the originals live

Course material stays **outside the repo**, in the maintainer's copy of the course folder
(where it is on their computer is noted in the untracked `CLAUDE.local.md`). The paths in the
index below are relative to that folder.

Do not copy PDFs or Word files into the repo. When content from them becomes app data,
it is transcribed (see below) and the transcription is what the app ships.

## How to read a source document

- **PDF:** read it directly with the Read tool, using the `pages` parameter. Poppler
  (`brew install poppler`, binaries in `/opt/homebrew/bin`) lets Read render each page
  as an image, so layout, checkboxes, and scanned pages are visible. For text with
  table columns intact, use `/opt/homebrew/bin/pdftotext -layout -f <page> -l <page>`.
- **Scanned PDF** (no text layer): read the page images; no OCR needed.
- **Word (.docx):** templates put much of their text in floating text boxes, which
  plain-text converters (pandoc, textutil) scramble. Convert to PDF with LibreOffice
  and read that. LibreOffice hangs inside Claude's sandbox, so run it in the
  user's terminal:
  `/Applications/LibreOffice.app/Contents/MacOS/soffice --headless --convert-to pdf --outdir <scratch dir> <file.docx>`

## From document to app data

1. Read the source and identify the content the app needs (prompts, worksheet rows,
   rating scales).
2. Transcribe it into structured data — program canon goes in `program-resources/`
   as JSON with a Zod schema, like any other persisted data.
3. The maintainer checks the transcription against the paper once. After that, the JSON
   is the source of truth; tests and the app read it, not the PDF.
4. Add a row to the table below.

## Links that no longer work

Publications are years old, so some of their links break. The rule (decided 2026-10-19):

- **Dead links (page not found, 404) are reported but kept** in the canon, as printed, so the
  reference stays on record and can be updated once a valid address is found. A replacement
  address goes in the canon with a transcription note naming the printed one.
- **Links whose site has been taken over** by something unrelated are removed, with a
  transcription note saying why — the app should never send anyone there.
- Check links by opening them in a real browser; scripted checks get blocked or time out on
  many government and university sites (403s and no-responses aren't proof of a dead link).

Dead links found on 2026-10-19 (kept, waiting for valid addresses):

| Guideline | Reference | Printed address |
|---|---|---|
| Economics | Financial assistance programs (My Land Plan, American Forest Foundation) | mylandplan.org/content/financial-assistance-programs |
| Economics | Profit from Your Woods (My Land Plan, American Forest Foundation) | mylandplan.org/profit-your-woods |
| Economics | Helping small landowners break into carbon markets (Ecotrust) | ecotrust.org/helping-small-landowners-break-into-carbon-markets/ |
| Forests | What are Forestry Best Management Practices? (SUNY ESF) | www.esf.edu/pubprog/forestmanage/ |
| Forests | Forestry Best Management Practices (American Forest Foundation) | mylandplan.org/content/forestry-best-management-practices-0 |
| Soil | Web Soil Survey: getting started (USDA NRCS) | websoilsurvey.sc.egov.usda.gov/app/gettingstarted.htm |
| Soil | Rototill Sparingly (University of Maryland Extension) | extension.umd.edu/…/Rototill Sparingly by Ron Dudley.pdf |

Removed on 2026-10-19 as taken over: Economics' "Ties to the Land" (tiestotheland.org) and
"Farmer to Farmer Podcast" (farmertofarmerpodcast.com).

Dead links found on 2026-11-03 (kept, waiting for valid addresses):

| Guideline | Reference | Printed address |
|---|---|---|
| Streams | Riparian Systems (USDA NRCS) | www.nrcs.usda.gov/Internet/FSE_DOCUMENTS/nrcs143_010137.pdf |
| Streams | Riparian Health: Evaluating the Health of Riparian Areas (Extension Foundation) | www.extension.org/pages/55552/riparian-health-evaluating-the-health-of-riparian-areas-an-overview |
| Streams | Guide to Oregon Permits in Riparian Areas (Oregon DSL) | oregon.gov/dsl/WW/Documents/water_related_permits_user_guide_2012.pdf |

Also on 2026-11-03: two other Streams addresses still work by redirecting to a more general page —
EPA's to www.epa.gov/nps, and ODA's NPDES page to its water and pesticides page. Kept as printed.
catalog.extension.oregonstate.edu can't be checked: the browser pane refuses it.

Dead links found on 2026-11-05 (kept, waiting for valid addresses):

| Guideline | Reference | Printed address |
|---|---|---|
| Wildfire | Reducing Wildfire Risks in the Home Ignition Zone (NFPA) | www.nfpa.org/-/media/Files/Training/certification/CWMS/ReducingWildfireRisksHIZ.ashx?la=en (server error) |
| Wildfire | Citizen Fire Academy (OSU Extension) | extension.oregonstate.edu/citizen-fire-academy |
| Wildfire | Oregon Forestland-Urban Interface Fire Protection Act (ODF) | www.oregon.gov/ODF/Fire/Pages/UrbanInterface.aspx |

Also on 2026-11-05: NFPA 1144's address redirects to its standard-development page, and
firewise.org to NFPA's Firewise USA page — both kept as printed. Ready Set Go (www.oregonrsg.org)
didn't load: the browser doesn't trust its security certificate, so it couldn't be checked; kept
as printed until someone can look.

Course links checked on 2026-11-12: 76 working links from the 2026
Canvas course were added to the guidelines and the plan's map links, marked `"from": "course-2026"`.
None of the dead links above has a working replacement in the course — where the course lists the
same resource, it uses the same dead address. Left out of the app: five dead course links, the
hijacked farmertofarmerpodcast.com (again), and three that now land on a general page. Pastures'
"Guide to basic infiltration tests" (nrcs142p2_052494.pdf, 404) was replaced with NRCS's soil health
demonstration videos page, which the course links; a transcription note names the printed address.

Dead links found on 2026-11-12 (kept, waiting for valid addresses):

| Guideline | Reference | Printed address |
|---|---|---|
| Wildlife | Creating Brush Piles for Upland Wildlife (USDA NRCS) | www.nrcs.usda.gov/Internet/FSE_DOCUMENTS/stelprdb1081685.pdf |

Also on 2026-11-12, rechecked: Profit from Your Woods, Forestry Best Management Practices (both My Land
Plan) and NRCS's Riparian Systems are still 404. water.epa.gov (Streams) and www.rvsss.us (Water) didn't
respond; Know Your Forest's timber pages redirect to new addresses and still work.

## Index

| Publication | Course folder path | Used for |
|---|---|---|
| EM 9335, *From Vision to Reality: Creating a Land Steward Property Management Plan* (2021) | `Week 1 - Land Steward Management Plan/From Vision to Reality …pdf` | Plan structure (ROADMAP.md v1.0); Worksheet 1, values (p. 8) → `program-resources/values-worksheet.json`; goals prompt, reality check questions, sample goals and the priority actions prompts (pp. 2, 5–6, with the template's pp. 10–12) → `program-resources/plan-goals.json` |
| Course readings, weeks 1–6 (Leopold, Kimmerer, the oak guides, the Mediterranean oak borer sheets, the pasture and grazing handouts, the NESFP worksheets, EC 1529) | each week's folder | Citations only, from their title pages → `program-resources/bibliography.json` (Resources page); uncertain fields are explained in its `transcriptionNotes`. EM 9335 p. 6's links → `program-resources/plan-resources.json` |
| Land Steward Property Management Plan Template (.docx, 15 pp.) | `Week 1 - Land Steward Management Plan/Land Steward Property Management Plan Template.docx` | Field-level shape of every plan section; printed plan layout |
| EM 9250, *Wildlife Habitat: Nurturing a Diverse Mix of Flora and Fauna* (2020) | `Week 2 - Oak Habitats/4WILDLIFEem9250.pdf` (Week 3 has a same-titled file, not compared) | Wildlife assessment: Worksheets 1–2, review, results (pp. 6–10) → `program-resources/assessments/wildlife.json`; assessment design in `docs/assessments.md` |
| EM 9303, *Pastures: Stewarding a Working Landscape* (2020) | `Week 4 - Pastures and Grasslands/Pastures - Stewarding a Working Landscape.pdf` (cover misprinted "EM 9250"; text layer damaged — transcribed from page images) | Pastures assessment: Worksheets 1–2, review, results (pp. 5–9) → `program-resources/assessments/pastures.json` |
| EM 9304, *Soil: The Dirty Secrets of a Living Landscape* (2020) | `Week 5 Healthy Soil/Soil - The Dirty Secrets of a Living Landscape.pdf` (cover misprinted "EM 9250"); same worksheets as `Week 5 Healthy Soil/6SOILem9304.pdf` | Soil assessment: Worksheets 1–2, results (pp. 8–11) → `program-resources/assessments/soils.json` |
| EM 9315, *Economics and Enterprise: Financial Considerations of Rural Life* (2021) | `Week 6 - Econ and Enterprise/9ECONOMICSem9315.pdf` (p. 5 cites Soil as "EM 9394") | Economics assessment: the one worksheet and its Summary (pp. 9–11), goal prompts (p. 8) → `program-resources/assessments/economics.json`; engine changes in `docs/assessments.md` |
| EM 9245, *Forests and Woodlands: Protecting an Ecosystem* (2019) | `Week 7 - Forests And Woodlands/Forests And Woodlands.pdf` | Forests assessment: Worksheets 1–2, review, results (pp. 9–14) → `program-resources/assessments/forests.json`; engine change (Worksheet 2 column labels) in `docs/assessments.md` |
| EM 9243, *Water Systems: Taking Care of a Precious Resource* (2019) | `Week 8 - Water Systems/8WaterSystemsEM9243.pdf` | Water systems assessment: Worksheets 1–2, per-system ratings and actions, results (pp. 8–12) → `program-resources/assessments/water.json`; engine change (review `systems`) in `docs/assessments.md` |
| EM 9244, *Streams and Riparian Areas: Clean Water, Diverse Habitat* (2019) | `Week 9 - Streams And Riparian Areas/Streams And Riparian Areas.pdf`; filled-in copy at `Riparian Assessment-Example.pdf` (course folder root, not used as data) | Streams assessment: Worksheets 1–2, review, results (pp. 6–9) → `program-resources/assessments/riparian.json`; plan in `docs/assessments.md` |
| EM 9247, *The Home Ignition Zone: Protecting Your Property from Wildfire* (2020) | `Week 10 - Wildfire Preparedness/Wildfire Preparedness.pdf` | Wildfire assessment: the one worksheet and Results (pp. 7–9) → `program-resources/assessments/wildfire.json`; plan in `docs/assessments.md` |
| 2026 Land Steward Training, Canvas course: module pages and resource libraries | canvas.oregonstate.edu (sign-in required); the review list is in git history (removed for v1.0) | 76 links added to each guideline's `references` and `videos` and to `program-resources/plan-resources.json`, marked `"from": "course-2026"` |
