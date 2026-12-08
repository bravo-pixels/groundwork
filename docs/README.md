# Developer notes

These are notes for people working on Groundwork, not help for people using it (that is inside
the app, under *Help*). Most files are **design records**. Each one shows what was proposed, the
decisions and who made them ("as proposed", "changed by the user"), and how it was built. Read the
*Status* line at the top first. Where a later change replaced part of a record, the record says
so at the top and names the file that replaced it.

Start with [VISION.md](../VISION.md), [ROADMAP.md](../ROADMAP.md) and [CLAUDE.md](../CLAUDE.md)
(the conventions), then [design-notes.md](design-notes.md).

## How the app works

- [design-notes.md](design-notes.md): palette, typography and voice. Every screen follows it.
- [plan-template-mapping.md](plan-template-mapping.md): where each field of the paper plan lives in the app and on disk.
- [sources.md](sources.md): where the program content came from, and how source documents are handled.
- [migrations.md](migrations.md): how plan files from older versions are upgraded.
- [backup.md](backup.md): backup and restore zips.
- [plans.md](plans.md): the list of plans, one folder each.
- [printing.md](printing.md): the print view, and Save as PDF.
- [updates.md](updates.md): the update check and the updater.
- [logging.md](logging.md): the problem log, and what it keeps out.
- [sample-plan.md](sample-plan.md): the made-up plan used for previews and smoke tests.

## Plan sections and screens

- [overview.md](overview.md): the page Groundwork opens on.
- [sidebar.md](sidebar.md): navigation.
- [assessments.md](assessments.md): the eight resource assessments.
- [zone-acreage.md](zone-acreage.md): zones and their acreage.
- [goals.md](goals.md): goals, planned actions, the project record and monitoring.
- [timeline.md](timeline.md), [reminders.md](reminders.md) and [calendar.md](calendar.md): when work is due.
- [photos.md](photos.md): photos and photo points.
- [field-notes.md](field-notes.md): dated notes from the land.
- [annual-review.md](annual-review.md): the yearly review.
- [margin-objects.md](margin-objects.md): contacts, references, attachments and program resources.
- [related-items.md](related-items.md): links between items across the plan.
- [settings.md](settings.md): the Settings page.
- [help.md](help.md): the in-app help.

## Releasing and the public repository

- [releasing.md](releasing.md): building, installing and tagging a release.
- [signing.md](signing.md): signing and notarizing on macOS.
- [going-public.md](going-public.md): the steps to the public repository and downloads for three systems.
- [windows-and-linux.md](windows-and-linux.md): the Windows and Linux builds.

## Audits

- [audit.md](audit.md): how a code audit is run.
- [audit-2026-11.md](audit-2026-11.md) and [audit-2026-12.md](audit-2026-12.md): the reports, each with the status of its fixes.
