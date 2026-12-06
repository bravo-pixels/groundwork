# Zones and acreage

**Status:** built 2026-12-03, for v1.0.6. The approach was chosen from three (see *Other ways
considered*), and the questions at the end were settled the same day, all as proposed.

As built: turning the switch on puts a typed line that can't be saved (a negative number) back to
its saved value, since it would otherwise block saving from out of sight. No help topic describes
zone acres or the acreage lines, so none changed.

## The problem

Acres are typed in two places: once per zone (template p. 3) and once per land type on the
Property page (template p. 2). Nothing connects them. Each page only checks totals, so two
breakdowns that disagree show no warning as long as their totals match:

| Land | Zones | Property page |
|---|---|---|
| Home | 0.5 | 1 |
| Garden / Irrigated | 0.3 | 0.3 |
| Forest (Mixed Forest 2.86 + Riparian 1) | 3.86 | 3.36 |
| **Total** | **4.66** | **4.66** |

The app can't compare the lines, because a zone doesn't say what type of land it is.

## The idea

1. Each zone can have a **land type**: one of the six acreage lines on the Property page.
2. The Property page gets a switch, **Use acres from my zones**. It starts off.
3. When it's on, each acreage line is the sum of the zones with that land type.

Acres are then typed once, on the zones.

## The zone

*Zone details* on the zone's page gets a **Land type** menu beside *Acres*: "Not set", then the
six lines in template order, with the labels the Property page uses. One land type per zone.
A half-pasture, half-oak zone picks the main one or becomes two zones.

*Add a zone* still asks only for a name. A new zone's land type is "Not set".

The zones table shows the land type in small text under the zone's name, above the counts. The
table keeps the paper's three columns.

## The Property page

Switch off (as today): every line is typed. Nothing changes.

Switch on:

```
Acreage
[x] Use acres from my zones

  0.5   Home site                       Home
  0.3   Irrigated (pasture, crops, …)   Garden
        Non-irrigated (pasture, other)
 3.86   Forest or woodland              Riparian, Mixed Forest
        Oak habitats (…)
        Other (…)

Total acreage  [ 4.66 ]
```

- **The lines are plain text, not boxes.** Each names its zones, as links to their pages. A line
  no zone has is blank, as an unfilled line is today.
- **The total is still typed.** It's often the number on the deed, and zones may not cover all
  the land.
- **A change to the switch is saved with *Save property*,** like the rest of the form.
- **Typed lines are kept.** Turning the switch off brings them back.
- **With no zones,** the switch can't be turned on. It says "Add zones first", with a link. If the
  last zone is removed while it's on, it can still be turned off.

### Notes under the lines

Quiet notes, never errors, as the acreage check is today. Only those that apply show, and only
while the switch is on:

| When | Note |
|---|---|
| A zone has acres but no land type | "Not counted above, because they have no land type: Creek corridor." |
| A zone has a land type but no acres | "No acres entered yet: Hay field." |
| Zones add up to less than the total | "6 acres aren't in a zone yet." |
| Zones add up to more than the total | "Your zones add up to 40 acres, more than the 38 total." |
| No total is typed | "Your zones add up to 32 acres." |

The last three add up **all** zones with acres, including those with no land type.

## Printing

- **p. 2, acreage:** prints the zone sums when the switch is on, in the same layout.
- **p. 3, zones:** unchanged. Land type doesn't print, because the paper has no column for it.

## Data

Two optional fields:

| File | Field | Values |
|---|---|---|
| `zones.json` | `zones[].landType` | `null` (not set), or `homeSite`, `irrigated`, `nonIrrigated`, `forestWoodland`, `oakHabitats`, `other` |
| `property.json` | `acreageFromZones` | `false` (default) or `true` |

Old plans open with no migration: both fields get their default (CLAUDE.md, *Conventions*).
`false` is this field's empty value. `schemaVersion` stays 1 in both files.

The sums are worked out when shown, never saved. Saving them would make a second copy that could
be wrong. The cost: while the switch is on, `acreageBreakdown` in `property.json` still holds the
old typed numbers, so someone reading the file by itself must check `acreageFromZones` first.

Older versions from 1.0.1 on open the plan read-only (`docs/releasing.md`), so they can't drop the
new fields. A version before 1.0.1 drops them if it saves those files. Acres are not lost.

## Building it

1. Schemas: the two fields, and a pure function that gives each line's sum and zones, with tests
   for missing acres, missing land type, and decimals (0.1 + 0.2).
2. Zone page and zones table: land type.
3. Property page: the switch, lines and notes. Onboarding doesn't show them.
4. Printing p. 2.
5. Sample plan: land types on every zone, so the switch can be tried. Check the help topics that
   mention zones or acreage.
6. Tests: an old plan opens unchanged; typed lines survive on, save, off; a smoke test that a
   zone's acres show on the Property page.

## Other ways considered

- **Only warn when lines differ.** Smaller, but acres are still typed twice.
- **One table for both.** Can't disagree, but leaves the paper's structure and makes people add
  zones before they can enter acreage.

## Decisions (settled 2026-12-03, all as proposed)

1. **Should the app suggest a land type from the zone's name** ("Mixed Forest" → Forest)?
   Proposed: no. A wrong guess is easy to miss, and choosing takes one click.
2. **Should the total also come from zones when it's blank?** Proposed: no. The note shows the
   sum, and the user types it if it's right.
3. **Should the sample plan start with the switch on?** Proposed: off. Its zones cover 32 of its
   38 acres, and off keeps today's printed pages the same.
