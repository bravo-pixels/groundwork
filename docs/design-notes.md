# Design notes

This document is the visual and tonal contract for Groundwork. If a design decision is not here, it is up for discussion. If it is here, it needs a real reason to change.

## Voice

Groundwork speaks the way an experienced Extension agent speaks: knowledgeable, unhurried, respectful of the reader's intelligence, not selling anything. Never chirpy, never bureaucratic, never in a hurry.

- Use the second person. "Your plan," not "the user's plan."
- Sentence case for everything — headings, buttons, labels. Not title case, not ALL CAPS.
- Say what a button does. "Save plan," not "Submit." "Add a goal," not "Create new."
- Empty states invite action. "No priority actions yet. Add one when you're ready." Not "Nothing here."
- Errors say what happened and what to try. They do not apologize.

## Palette

Groundwork's palette is drawn from the landscape it describes — dry-summer grasses, oak woodland, damp winter earth. Not the terracotta-and-cream that every AI-generated app defaults to.

Working palette (subject to refinement once the first real screens exist):

- **Ink** `#1F2420` — primary text, deeply desaturated near-black with a hint of green-brown
- **Paper** `#FAF8F3` — page background, an off-white that reads as unbleached rather than warm cream
- **Moss** `#4C6B4A` — primary accent, a settled forest green used sparingly for emphasis
- **Bark** `#8A6E4B` — secondary accent, warm brown for section markers and dividers
- **Sky** `#7A9BB2` — cool accent reserved for links and interactive-state highlights
- **Chalk** `#E8E4D9` — quiet surfaces (cards, wells) that need to sit back from the page
- **Alert** `#B4553D` — reserved for genuine warnings and destructive-action confirmation only

Do not add a color to this list without updating this file.

## Dark mode

Groundwork supports light and dark mode, chosen in Settings: *Match this computer* (the default, which follows the system as it changes), *Light* or *Dark*. Dark mode is not a different app — same landscape metaphor, same accent hues, just lit differently: "damp winter earth" after dark rather than at midday.

- **Night** `#161911` — page background. The same near-black-with-a-green-hint family as Ink, just darker; Ink itself becomes the quiet-surface tone.
- **Loam** `#232720` — quiet surfaces (cards, wells), a step lighter than Night so they lift slightly off the page, mirroring how Chalk sits apart from Paper in light mode.
- Text swaps to **Chalk** `#E8E4D9`, not Paper — a soft warm off-white reads easier than a bright one at night. Muted text is `#9BA398`.
- Moss, Bark, Sky, and Alert all get lightened for legibility against a dark background — same hues, same meanings, just brighter: Moss → `#7A9F73`, Bark → `#B08F63`, Sky → `#9AB8CC`, Alert → `#D97A62`. Text sitting on top of these (button labels, etc.) is Ink, not Paper — the lightened accents are bright enough that dark text reads better on them.
- Borders stay hairline-subtle in dark mode too (`#2E332A`), matching light mode's already-quiet border-on-background contrast — this is deliberate in both themes, not an oversight.
- Button hovers use Sky in both themes: full Sky with Ink text in light mode; in dark mode Sky at 30% (outline) or 50% (ghost), keeping the Chalk text — Ink on those tints is unreadable. Anything clickable shows the pointer cursor (`globals.css`).

Every pairing above is checked against WCAG AA (4.5:1 for text). Do not add a dark-mode color without checking contrast and updating this list.

## Logo

The app icon is a tree on a green field: a full, leafy crown over a dark brown trunk standing on a
ground line, the name "GroundWork" beneath it, and the tree's roots reflected faintly below the
name. Chosen 2026-11-12, replacing the seedling-at-the-horizon icon of 2026-10-07 (in git history
as `src-tauri/icons/icon-source.svg`).

- **Artwork:** `src-tauri/icons/icon-artwork.png`, 1000 px square, full-bleed. The in-app logo
  (`src/components/Logo.tsx`) uses it directly, with its corners rounded in the app icon's
  proportion (radius 22/92 of the width).
- **App icon master:** `src-tauri/icons/icon-source.png`, made from the artwork: scaled to an
  824 px tile with those rounded corners, centered on a transparent 1024 px canvas, the margin
  macOS app icons expect. Every icon in that folder is generated from it:
  `npx tauri icon src-tauri/icons/icon-source.png` (the `android/` and `ios/` folders it also
  makes are git-ignored — no mobile builds yet). Replace the artwork, remake the master the same
  way, and regenerate.
- **Where it appears:** the app icon; the top of the sidebar, 112 px, where it stands in for the
  app's name (so it has the alt text "Groundwork" and there is no separate title); the Welcome
  screen, 96 px; and *Settings › About Groundwork*, 96 px. Beside a heading that already names the
  app, it's decorative.
- **The logo is exempt from the palette.** Its bright leaf greens and soft radial glow aren't
  palette colors and the glow is a gradient; both stay in the logo and never come into the
  interface. The name in the artwork is spelled "GroundWork"; in text the app is still
  "Groundwork".

## Typography

One typeface family for the UI: **Inter**, with tabular numerals enabled for dates and tables. Inter is boring on purpose — the app is not trying to be a design portfolio, it is trying to help someone plan their land.

For headings within the plan document itself (property descriptions, vision statements, assessments), consider **Source Serif 4** to give the document a written-record feel distinct from the app chrome. This is a decision to make once the first plan-detail screens are built.

**Decided, with the Vision screen (the first plan-detail screen):** use Source Serif 4 for plan-document content — the rich-text body the user writes (vision statements, and later property descriptions and assessment findings) and its headings. App chrome (nav, buttons, labels, form fields) stays Inter throughout. In Tailwind terms: `font-sans` (Inter Variable) is the default; plan-document content opts into `font-serif` (Source Serif 4 Variable).

Type scale, in rem:

- 0.75 — small labels, metadata
- 0.875 — body default
- 1.0 — emphasized body
- 1.25 — subsection heading
- 1.5 — section heading
- 2.0 — page title

Line height 1.5 for body, 1.25 for headings. Line length capped at 72 characters for body prose.

### Headings

One scale for every screen, defined once in `src/styles/globals.css` (2026-11-12, at the user's
request: titles weren't distinct enough from the text under them). Body text is 14px.

| Class | Used for | Look |
| --- | --- | --- |
| `heading-1` | The page title (`h1`) | Source Serif 4, 30px, with a rule under it |
| `heading-2` | A section of the page (`h2`) | Inter medium, 20px, with a rule under it and a little more room below |
| `heading-3` | A part inside a section (`h3`) | Inter medium, 16px, no rule |

- **The rules are grey, never a link or accent color:** ink at 20% (`border-foreground/20`), the
  same way the printed plan draws its rules, so no new color. They're stronger than the hairline
  card borders on purpose: they mark where a section starts.
- **A section title sharing its line with a link or button** (Overview's *Your plan · Continue*,
  References' groups) puts `heading-row` on the row, so the rule runs under all of it.
- **Photos, field notes and attachments** used on several pages take a `level`: 2 where they're a
  section of the page (a zone's page, a photo point's notes), 3 inside one (an assessment Summary).
- **Not headings by this scale:** form-field labels that are `h2`/`h3` for structure (an action's
  *Description*, *Steps*), year dividers in lists, and printed sheets, which keep their own.

## Layout

- Content-first, generous whitespace. This app is not a dashboard.
- One primary column at 640–720px wide for reading-heavy screens (vision, description, assessments). A wider two-column layout is acceptable for list-and-detail views (actions, contacts).
- Sidebars for navigation, not for advertising features.
- Cards are used to group related content, not to decorate. When cards are used, they share the same border-radius (6px), the same border (`1px solid #E8E4D9`), and no shadow.
- Section dividers are hairlines, not shadowed panels.

## Print

The printed plan (`docs/printing.md`) uses the same two typefaces: Source Serif 4 for what the
user wrote, Inter for labels and headings of boxes. It is ink on paper whatever the app's theme
(`.plan-paper` resets the tokens to their light values); rules and writing lines are ink at
reduced opacity, not a new grey. No backgrounds, no color — sage and clay would print as muddy
greys. US Letter, 0.75 in margins.

## What Groundwork does not look like

Explicitly avoid these AI-app defaults:

- Cream-and-terracotta palette (the #F4F1EA + #D97757 combination that everyone uses)
- Big serif hero headline with a single word italicized
- All-caps tracked-out eyebrow labels above every heading
- Middle-dot metadata strings (`Author · Date · Category`)
- Gradient washes as decoration
- Identical rounded cards for everything, all with the same soft grey shadow
- Fade-and-slide-up entrance animations on scroll
- A `→` appended to every button and link

## Motion

Motion is almost absent by default. When it appears, it exists to show what changed — a menu opening, a dialog appearing, a saved state being confirmed. Never decorative. Always respects `prefers-reduced-motion`.

## Density

Groundwork's design center is a landowner at a kitchen table, not a professional using a dense productivity tool. Prefer larger touch targets (minimum 44×44 px), generous line-height, and comfortable padding over information density. If a screen feels crowded, cut something.

## Accessibility floor

- All text meets WCAG AA contrast against its background.
- All interactive elements are keyboard-reachable and have visible focus.
- A one-line answer that may be long uses `WrappingInput`: it wraps and grows to show all its text. Plain inputs are for short answers (dates, numbers, email, search).
- All form fields have real labels (not just placeholder text).
- All images have alt text; decorative images use `alt=""`.
- Motion respects `prefers-reduced-motion`.

These are the floor, not a stretch goal.
