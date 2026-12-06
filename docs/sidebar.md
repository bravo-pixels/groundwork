# Sidebar

**Status:** designed 2026-11-07; decisions settled the same day, all as proposed. On 2026-11-13
**every group became a dropdown** (see *Every group folds*), which replaces the fold-away note
below and Decision 3. The user may
later turn some groups into dropdowns, so the groups are built from one list in `AppShell.tsx`
(`NAV_GROUPS`) that a fold-away group can be added to. **Built** 2026-11-07. As built: group headings are upper-cased by CSS only, so screen readers and tests read them as
written; each group's entries are a list named by its heading.
After a first look in the dev app, the user had **Resource assessments fold away** (a pulldown):
once assessed, the guidelines are visited less than the rest. Being both a page and a group, its row
is styled as a page link (same font, colour, hover and selected state); a chevron button beside
the text, before the status marker, opens and closes the list. To fit both, the sidebar is
16rem wide (up from 15rem, Decision 5), which also lets every guideline name fit on one line. It's closed
by default, opens when you arrive on an assessments page (and can still be closed there), and the
choice is remembered on this computer (`groundwork:nav-open` in local storage, not the plan
folder). Other groups stay open; `foldable: true` in `NAV_GROUPS` folds any of them.

Since v0.10.0 the open plan's name sits under the logo, and *Settings* is the last entry, above the
version (`docs/settings.md`). The logo is 112 px and carries the app's name, so there's no
separate title (`docs/design-notes.md`, "Logo").

ROADMAP.md, v1.0 *Views*: "Sidebar grouped by the paper plan's sections, once Goals and Actions
add more of them." They have — and so have monitoring and the four margin pages.

## Where it stands

The sidebar (`src/routes/AppShell.tsx`) is one flat list of up to 25 entries:

```
Overview
Property · Map and zones · Property description · Stewardship values · Vision
Resource assessments
   Forests and woodlands · Wildfire preparedness · … (up to 8, most wrap to two lines)
Goals · Priority actions · Project record
Photos · Field notes · Annual review
───────────
Contacts · References · Attachments · Resources
```

- With all eight guidelines chosen it is about 1,000 pixels tall — taller than the window — and
  it scrolls away with the page, so on a long page the way to another section is gone.
- Nothing says which entries belong together. *Stewardship values* sits with the property; the
  monitoring pages have nothing marking them as monitoring.
- The sidebar is 14rem wide, so most guideline names and "Property description" wrap.

## What it looks like

The plan's own five parts (ROADMAP: *Your property → Your vision → Resource assessments → Your
plan → Monitoring*), then the binder's back pockets, each under a quiet heading:

```
[logo]
Oak Hollow

Overview

YOUR PROPERTY
  Property                    ●
  Map and zones               ●
  Property description        ●

YOUR VISION
  Stewardship values          ●
  Vision                      ●

RESOURCE ASSESSMENTS          ◐   ← the heading is the link to choosing guidelines
  Forests and woodlands       ●
  Wildfire preparedness       ●
  …

YOUR PLAN
  Goals                       ●
  Priority actions            ●
  Timeline                        ← above Project record since 2026-12-05 (the user's order)
  Project record                  ← its own page since 2026-12-04 (docs/goals.md); no marker

MONITORING
  Photos
  Field notes
  Annual review               ●

RECORDS                           ← Decision 2
  Contacts
  References
  Attachments
  Resources

Version 0.8.0
```

- **Group headings** are small, muted, upper-case Inter — the look of the template's section
  labels — and not links, except *Resource assessments* (Decision 3).
- **Entries keep their names and status markers** as now; the order inside each group is the
  template's.
- **The sidebar stays in place** while the page scrolls, and scrolls on its own when it is taller
  than the window (Decision 4).
- **Width:** 15rem instead of 14rem, so "Property description" and most guideline names fit on
  one line (Decision 5).
- Nothing else changes: the same routes, Overview first, the print button and Back above the
  page.

## Every group folds (2026-11-13)

*Designed and settled 2026-11-13: the user found the sidebar overwhelming and asked for every
group title to be a dropdown. Of three layouts drawn side by side, the user chose A.*

```
Overview

⌄ YOUR PROPERTY                 ← the group you're in opens by itself
    Property                  ●
    Map and zones             ●
    Property description      ◐
› YOUR VISION                 ●  ← a closed group shows one combined marker
⌄ RESOURCE ASSESSMENTS
    Choose assessments        ◐  ← the chooser, now an ordinary entry
    Forests and woodlands     ●
    …
› YOUR PLAN                   ◐
› MONITORING                  ●
› RECORDS                        ← nothing in it is ever "done": no marker

Settings
Help
```

1. **Titles are dropdowns, never pages.** Each title is one button (chevron, then the title) that
   shows or hides its pages. *Resource assessments* stops being a link: the chooser becomes the
   first entry in its group, **Choose assessments**, with the status marker the heading had. This
   is the alternative of Decision 3 below, which fits once every title folds; it puts the
   chooser first, where a new plan needs it, and leaves one kind of title row. (Turned down: B,
   keeping *Resource assessments* as a link with its own chevron, one title unlike the others;
   C, the chooser as a quiet last entry, easy to miss on day one.)
2. **Which are open.** The group holding the page you're on opens by itself (and can still be
   closed there). Any other opens and closes by hand, and stays as you left it: remembered on this
   computer (`groundwork:nav-open`, as before), not in the plan. Several can be open at once.
3. **Markers on closed groups.** A closed group shows one marker after its title, combined from
   its entries' (done when all are, not started when none are, otherwise started). Open, the
   entries show their own. A group with no markers (*Records*) shows none. This replaces
   Decision 6 for closed groups only.
5. **Choose assessments set apart** (settled the same day, C of four drawn: a hairline only, an
   icon only, both, or indenting the guidelines). It manages the guidelines below it, so it has a
   small checklist icon (Lucide `ListChecks`, muted) before its name and a hairline under it when
   guidelines follow. Indenting was turned down because long guideline names wrap at this width.
   Marked `manages: true` in `NAV_GROUPS`, so another group could use it.
6. **Unchanged:** Overview at the top, Settings and Help at the bottom, the routes, the order, the
   width, and the sidebar fixed to the window.

**Open groups are framed (2026-12-06).** With several groups open, the user found the sidebar
cluttered, so an open group (title and pages) sits inside the app's card border: the 1px
hairline, 6px radius (`design-notes.md`), shaded with the quiet-surface colour at half
strength (`bg-muted/50`, as the Photos selection bar): a full step would hide the title's
hover, which is that colour. Closed groups keep the same border, unseen,
so opening one moves nothing.

## Decisions (settled 2026-11-07, all as proposed)

1. **The groups.** *Proposed:* the plan's five parts as ROADMAP names them, then the margin pages
   — with *Stewardship values* under *Your vision* (Worksheet 1 feeds the vision: EM 9335 p. 3)
   and *Annual review* under *Monitoring*. *Alternative:* the template's page order only (values
   under the property, review on its own).
2. **The last group's name.** *Proposed:* **Records** — contacts, links, files and the
   bibliography are what you keep alongside the plan. *Alternatives:* **Binder** (EM 9335's
   three-ring binder); **Reference**.
3. **Resource assessments.** *Proposed:* the heading itself stays the link to the assessments
   page (choosing guidelines), with the overall status marker, as now; the guidelines sit under
   it. *Alternative:* a plain heading, and an *All assessments* entry first in the group.
4. **Long sidebars.** *Proposed:* the sidebar is fixed to the window and scrolls on its own; the
   current page's entry is scrolled into view when it opens. No collapsing. *Alternative:*
   groups that fold away (each remembered on this computer), opening the one you're in.
5. **Width.** *Proposed:* 15rem (240px), up from 14rem; the page column keeps its 720px.
   *Alternative:* keep 14rem and let names wrap.
6. **Status on headings.** *Proposed:* none, except *Resource assessments*' existing one —
   Overview already shows each section's state. *Alternative:* a marker on every group heading
   (done when all its entries are).
7. **Release.** *Proposed:* v0.8.1, a patch — nothing new is stored. *Alternative:* fold it into
   the next minor release.

## Your own order (decided 2026-12-05)

**Status:** decided 2026-12-05, all three decisions as proposed.

From using v1.1.3: the user wants the main menu in their own order, set in Settings by dragging,
with a button back to the default. (Also done the same day: a group title shows the pointing hand
on hover, as links do.)

### What it looks like

**Settings → Menu order**, after *Appearance*. A list of the groups, each with its pages under
it, every line with a grip to drag it and up / down arrows for the keyboard (the same control as
the assessments' lists, `ListEditor`). A page moves within its group. **Reset to default menu order**
puts everything back as the plan reads (the order above). The sidebar changes as soon as a line
is dropped; there is no Save.

Fixed in place: *Overview* first, *Settings* and *Help* last; under *Resource assessments*,
*Choose assessments* first and the guidelines in the order chosen on that page.

### Saved data

Nothing in the plan folder: like the theme and which groups are open, the order is a preference
of this computer, in `localStorage` (`groundwork:nav-order`: group ids, and page paths per
group). Groups or pages it doesn't name (added in a later version) go where the usual order puts
them; names it has that are gone are skipped.

### Decisions (settled as proposed)

1. What moves: the groups, and the pages within each group (proposed); or groups only; or pages
   anywhere, across groups.
2. Where it's kept: on this computer (proposed); or in the plan folder, so it follows the plan
   to another computer.
3. One reset for everything (proposed); or a reset per group as well.
