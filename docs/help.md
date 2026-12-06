# Help

**Status:** proposed 2026-11-13; layout changed by the user to one page, and all seven decisions
settled the same day (1 and 5 changed by the user, the rest as proposed). **First build** 2026-11-13:
the page (`src/features/help/`), the `help` route, the sidebar link, topic 2, a smoke test and the
CLAUDE.md line. All ten topics followed the same day (topic 10 retitled *A plan opened by a newer Groundwork*,
since the note itself names the version). Released in v1.0.2. **Then** the Learn more links
(`features/help/LearnMore.tsx`; accessible name "Learn more: <topic>") on the six pages, and
*Groundwork Help* (⇧⌘/, shown as ⌘? only if macOS draws it so) first in the macOS Help menu,
`appMenu.ts`, set as the app's Help menu. Still to come: F1, with the Windows and Linux work. The
menu item, its shortcut and the Learn more links were checked by the maintainer in the dev app
(`npm run app:dev`) on 2026-11-13: all work as expected.
Along the way: Resource assessments said *Unsaved changes* on opening when the saved list wasn't in
catalog order (the sample plan's is not), so Learn more there asked "Leave without saving?". It
now compares which guidelines are chosen, not their order.

As built, topic 2 differs from the sample below in three places, all checked against the screens:
Economics, Soils and Wildfire have no Review step, so it says "Where an assessment has a *Review*
step"; their summaries offer concerns straight from the worksheet, so it says "the concerns from
your answers"; and the sidebar calls the goals page *Goals*, so it says "the *Goals* page". The
component is now the source for the text. Contents and Back-to-contents links scroll to their
heading (React Router's `ScrollRestoration` handles the hash, and headings carry `scroll-mt-12` to
clear the title bar), and Back from another page returns to the spot left. A jump straight to an
anchor from another page arrives with the Learn more links, and is checked then.

`ROADMAP.md`, *Windows and Linux — after v1.0*: "Help: one Help page inside the app, with short
topics on the ideas no single page explains" (added with this file), so help is in place before
the first public release, for users who never took the course alongside the maintainer.

## Why, and what help is for

Groundwork is meant to be learnable without help, and mostly is: every page opens with a
paragraph on what the section is for (`VisionEditor.tsx` and the rest), each assessment has an
About step, empty states say what to do next, and buttons say what they do. Help does not repeat
any of that, and it does not explain controls.

Help is for the **ideas that no single page explains**, the ones a first-time user meets across
several pages, or only once a year:

- how the sections connect, so work done early shows up again later;
- where the plan lives on disk, and what that means for sync, backups and a new computer;
- the things done rarely enough to forget: printing, restoring a backup, the annual review.

It is written for **someone in their first week with the app**, who has taken or is taking the
Land Steward course, knows their land, and has never seen the code or these docs.

## Where it stands

- **No help exists.** The nearest things are the page intros, the assessment About steps, the
  Resources page (OSU guides and tools) and the sample plan (`?sample`, development only).
- **The sidebar** ends with *Settings*, then the version line (`src/routes/AppShell.tsx`).
- **The app menu** is built in TypeScript, macOS only (`src/lib/tauri/appMenu.ts`, called from
  `App.tsx`): it adds *Print…* to File and *Settings…* to the app menu. A Help menu item needs no
  Rust.
- **Windows and Linux** (`docs/windows-and-linux.md`) will add `fileManagerName()` (Finder, File
  Explorer, "your file manager") and Ctrl instead of ⌘. Help text that names either uses those.

## What it looks like

### One Help page (`/help`)

*Changed 2026-11-13 by the user from a page per topic: one page, with its own contents.*

A **Help** link in the sidebar, under *Settings*, opens a single page:

- **Contents** at the top: each topic's title and the one-line question it answers, in the order
  below, each linking down to its topic (`/help#assessments`).
- **The topics** follow, one after another, each under its own heading (`heading-2`). A topic has
  two parts:
  1. **The main text.** Two to five short paragraphs that answer the question in the title and
     stop once the reader can carry on. Written in the order things happen in the app.
  2. **Questions** (optional). Short questions and answers below, for the edge cases a reader
     goes looking for: "I reworded a goal — is it still linked?" Each question is a `heading-3`
     with its own anchor (`/help#assessments-reworded`).
- Each topic ends with links to the pages it talks about ("Go to Resource assessments") and a
  quiet **Back to contents** link.

Why one page: help is read by browsing as much as by looking something up, and one page lets a
reader scroll through everything, keeps every topic one click from the contents, and makes a
missing topic easy to spot. At ten topics of a few hundred words each it stays a comfortable
length. If it grows past that, splitting it into pages is a later change that keeps the same
anchors as addresses.

Anchors are stable slugs in the code (`assessments`, `plan-folder`, `backups`…), never generated
from the heading, so rewording a title doesn't break a link to it. React Router's
`ScrollRestoration` scrolls to the element named by the hash on navigation; that's confirmed
during the build, and a small effect on the page does it if not. Back returns to the page the
reader came from, at the spot they left.

### Links into Help from other pages

A small **Learn more** link at the end of a page's intro paragraph, only where a page depends on
an idea it can't explain itself (Decision 4). Each goes to its topic's anchor on the Help page:

| Page | Links to |
| --- | --- |
| Resource assessments (the chooser) | How your assessments shape your plan |
| An assessment's *Summary for your plan* | How your assessments shape your plan |
| Major goals, Priority actions | How your assessments shape your plan |
| Settings → Your plans, Backups | Where your plan is saved; Backups |
| Timeline (*Add to calendar…*) | Reminders and your calendar |

### The Help menu and F1

The sidebar link is the way in on every system; a keyboard way joins it on each (Decision 5):

- **macOS:** *Groundwork Help* (⌘?, `CmdOrCtrl+Shift+/`) in the system Help menu opens `/help`,
  added in `appMenu.ts` the way *Print…* and *Settings…* are: find the Help submenu, append, or
  create it if missing. macOS adds a search field to that menu on its own; it searches menu items,
  not the help text, which is fine — and with our item in it the menu is no longer empty.
- **Windows and Linux:** no menu bar there (`docs/windows-and-linux.md`, Decision 3), so **F1**,
  the standard Help key, opens `/help`, with the Ctrl+P and Ctrl+, handlers planned in that file's
  step 3.

## Topics

Each topic names, in a comment at the top of its file, the design docs it describes, so a change
to one of those docs is a reminder to check the topic.

| # | Topic | The question it answers | Describes |
| --- | --- | --- | --- |
| 1 | How your plan is put together | What are all these sections, and do I have to go in order? | sidebar, `plan-template-mapping.md` |
| 2 | How your assessments shape your plan | How does what I write in one place show up in another? | `assessments.md`, `goals.md` |
| 3 | Where your plan is saved | Where is my plan, and can I keep it in iCloud Drive or Dropbox? | `plans.md`, CLAUDE.md *Data model* |
| 4 | Backups | How do I make a backup, and how do I get my plan back from one? | `backup.md` |
| 5 | Printing and saving a PDF | How do I get my plan on paper, or as a PDF to send someone? | `printing.md` |
| 6 | Photos, notes and attachments | Where do photos and documents go, and how do I find them again? | `photos.md`, `field-notes.md`, `margin-objects.md` |
| 7 | Reminders and your calendar | How will Groundwork remind me, and can I put dates in my calendar? | `reminders.md`, `calendar.md` |
| 8 | The annual review | What is the annual review, and when do I do it? | `annual-review.md` |
| 9 | More than one plan, or a new computer | How do I keep a second plan, or move mine to another computer? | `plans.md`, `backup.md` |
| 10 | A plan you can read but not change | Why can I read my plan but not change it? | `releasing.md`, the audit (read-only newer plans), `migrations.md` (retitled 2026-12-04 to cover a plan waiting on an update) |

Ten topics is the ceiling for now. A new topic needs a question a first-week user would actually
ask; a feature getting a topic of its own is not the reason.

## How a topic reads

The voice is the app's (`docs/design-notes.md`, *Voice*): an experienced Extension agent,
second person, sentence case, unhurried. On top of that:

- **Start from what the reader is doing**, not from how the app works. "When you answer a
  worksheet…", not "Worksheet answers are classified as…".
- **Use the words on the screen**, exactly, in italics: *Summary for your plan*, *Add as a major
  goal*, *Make it an action*. If a label changes, the topic changes with it.
- **No words from the code or these docs.** Not "row", "canon", "promoted", "adapter", "schema",
  "sidecar", "suggestions box". The reader's words are "your answers", "your plan", "the list
  below".
- **Short.** A paragraph is two to four sentences. If the main text passes five paragraphs, the
  rest belongs in Questions, or the topic is two topics.
- **Tell, don't warn.** Say what happens ("your answers are kept"); save cautions for things that
  can actually lose work, and say what to do instead.
- **No screenshots** (Decision 6). Words name the screen; screenshots go stale with every label,
  and need a second copy for dark mode.
- **Platform words** go through `src/lib/platform.ts`: `fileManagerName()` for Finder, `shortcut()`
  for ⌘ or Ctrl, and `platform()` where a whole sentence differs (saving a PDF) or only applies to
  one system (iCloud placeholders stopping a backup, Mac only). A question about one way of
  installing is shown only to copies installed that way: *Why does mine send me to a download
  page?* only where `installedFromDeb()` (`src/lib/tauri/updater.ts`) says so.

## Sample topic: How your assessments shape your plan

Written in full, as it would appear. The facts are checked against `derive.ts`, `actionLinks.ts`,
`ReviewStep.tsx`, `SummaryStep.tsx`, `GoalsEditor.tsx` and `ActionsList.tsx` as of v1.0.1.

> # How your assessments shape your plan
>
> Each assessment you do feeds the next part of your plan, so by the time you set your goals and
> actions you're choosing from your own thinking, not starting from a blank page.
>
> **Choosing your assessments.** On *Resource assessments*, choose the guidelines that fit your
> land. You don't need all eight. Each one you choose gets its own page in the sidebar, its own
> summary in your printed plan, and its own references.
>
> **From your answers to the review.** As you answer a worksheet, Groundwork notices which answers
> point to a concern, which show something in good shape, and which you marked *Not sure*. On the
> *Review* step they're listed under each box, ready to add with one click. You decide what goes
> in, and you can change the wording.
>
> **From the review to your summary.** On *Summary for your plan* you write the goals and the
> follow-up actions for that part of your land. Practices you marked *Need to do* or *Consider*,
> and the concerns from your review, are listed below, ready to add as follow-ups.
>
> **From your summaries to your plan.** Those goals and follow-ups come back later. On *Major
> goals*, the goals from every assessment are listed under *Goals from your assessments*; choose
> three to five with *Add as a major goal*. On *Priority actions*, your follow-ups are waiting,
> grouped by assessment; *Make it an action* turns one into a project with dates and steps.
>
> ## Questions
>
> **Something I added disappeared from the list below.** It moved up into your list. The list
> below only shows what you haven't added yet. Remove a line from your list and it comes back.
>
> **I reworded a goal. Is it still linked to my answers?** Yes. Change the wording as much as you
> like.
>
> **Why does a follow-up show "In progress"?** You made it into an action, and it shows how that
> action is going. You mark progress on the action itself, not on the follow-up.
>
> **I don't see my worksheet answers on the Major goals page.** Goals come from each assessment's
> *Summary for your plan*. Add a goal there first, and it will show up.
>
> **I un-chose a guideline. Did I lose my work?** No. Its answers are kept, and they come back if
> you choose it again. Major goals and actions you already made from it stay in your plan.
>
> Go to *Resource assessments*.

The last answer (major goals and actions stay when their guideline is un-chosen) was checked in
the browser preview's sample plan on 2026-11-13: with Pastures and Streams un-chosen, their major
goals and the creek-fence action stayed, and only their suggestions left the Goals page.

## Building it

- **Where the text lives:** `src/features/help/`, one component per topic
  (`topics/AssessmentsTopic.tsx`), plus `topics.ts` listing each topic's slug (its anchor), title,
  question and component, in order. `HelpPage.tsx` builds the contents and the topics from that
  list, so the two can't disagree. Plain JSX: paragraphs, headings, `<em>` for screen words, and
  `Link` for "Go to…" (Decision 2).
- **Route:** `help` in `router.tsx`, inside the app shell, so the sidebar and Back button stay. An
  unknown anchor just opens the page at the top.
- **No new dependency.** No Markdown library, no search library, no tour library.
- **Printing:** not offered at first (Decision 7). Help isn't part of the plan, so it stays out of
  `/print`.
- **Smoke test:** one case in `e2e/smoke.spec.ts`: the sidebar's Help link opens the page, and a
  contents link brings its topic into view.
- **Keeping it true:** CLAUDE.md's *Testing* line "New guidelines and plan sections get sample
  content when they're built" gains "and a check of the help topics that describe them". The
  comment at the top of each topic names the docs it describes.
- **Build order:** the page, the route and the sidebar link, with topic 2 as written above; then
  the other topics, a few at a time, each reviewed by the maintainer; then the Learn more links and
  the Help menu item.

## Not part of this

- A guided tour, coach marks or tooltips on first launch. Onboarding and the page intros do this
  job, and design-notes rules out decorative motion.
- A help website. Possible later, once the repo is public, as a copy of these topics — not a
  replacement, since the app works offline.
- Apple Help Book (Help Viewer): macOS only, and Groundwork is going to Windows and Linux.
- Help on the Land Steward material itself: that is OSU's, and the About steps and Resources page
  already link to it (VISION.md, *Not a replacement for expert advice*).

## Decisions

Settled first, 2026-11-13: **one Help page with its own contents and anchor links**, not a page
per topic (the user's change; see *What it looks like*).

1. **Roadmap placement.** *Settled 2026-11-13, the alternative:* a line in *Windows and Linux —
   after v1.0*, before the first public release, so help is in place for the users who need it
   most. (Proposed was v1.2, *Living plan*.)
2. **Where the text lives.** *Settled 2026-11-13, as proposed:* JSX components, one per topic. Links into the app are real
   links, and there's no dependency. *Alternative:* Markdown files rendered by a library, easier to
   edit outside the code, but one more dependency and no in-app links without extra work.
3. **Search.** *Settled 2026-11-13, as proposed:* none. Ten topics on one page, with contents at the
   top. (The app's window likely has no ⌘F find-in-page, so the contents are the only way in;
   checked during the build.) *Alternative:* a filter on topic titles
   and questions, a few lines of code, added if the list grows.
4. **Learn more links.** *Settled 2026-11-13, as proposed:* on the pages in the table above (five
   rows, six pages), and nowhere else, added last in the build once their topics exist.
   *Alternative:* none at first; add them once the topics exist and it's clear which pages need
   them.
5. **Help menu and F1.** *Settled 2026-11-13:* on macOS, *Groundwork Help* (⌘?) in the Help menu,
   added in `appMenu.ts` (no Rust); on Windows and Linux, which have no menu bar, F1 opens Help.
   The sidebar link everywhere. (Proposed was the macOS menu item; F1 was added on the user's
   question about Windows and Linux.)
6. **Screenshots.** *Settled 2026-11-13, as proposed:* none, words only; a topic that turns out to
   need a picture once written can get one then. *Alternative:* a few, captured from the sample
   plan in both themes, re-taken when screens change.
7. **Printing help.** *Settled 2026-11-13, as proposed:* not offered. Help isn't part of the plan,
   so it has no print section, and ⌘P on the Help page opens the plan's print view as it does
   elsewhere. *Alternative:* a *Print help* button that prints the
   whole page through the system print dialog — simpler now that help is one page.
