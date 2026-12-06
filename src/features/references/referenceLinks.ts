import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { GUIDELINES } from "@/lib/schema/guidelines";
import { BIBLIOGRAPHY, PLAN_RESOURCES, type BibliographyEntry } from "@/lib/schema/programResources";
import { bibliographyKey, type ProgramLinkChange, type Reference, type ReferenceSection, type References } from "@/lib/schema/references";
import { matchesWords } from "@/lib/search";

/**
 * The References and Resources pages' content, worked out from the program
 * canon and the user's references.json (docs/margin-objects.md). The
 * program's own text is never changed; the user's corrections and
 * retirements are applied here.
 */

export interface LinkItem {
  /** For a program link, what a change is keyed by (`of`); for your own, `ref:<id>`. */
  key: string;
  title: string;
  url: string | null;
  source: string;
  note: string;
  origin: "program" | "yours";
  /** A program link you corrected. */
  changed: boolean;
  retired: boolean;
  /** The program's own title and URL, for "Restore the original". */
  original: { title: string; url: string | null } | null;
  /** Your own reference, when it's yours. */
  reference: Reference | null;
}

interface LinkGroup {
  label: string;
  items: LinkItem[];
}

export interface ReferenceSectionGroup {
  section: ReferenceSection;
  title: string;
  /** Where the section is in the plan. */
  backLinks: { label: string; to: string }[];
  /** A guideline chosen for this property, or a section that always shows. */
  open: boolean;
  groups: LinkGroup[];
  retired: LinkItem[];
}

function programItem(key: string, title: string, url: string | null, source: string, changes: ProgramLinkChange[]): LinkItem {
  const change = changes.find((c) => c.of === key);
  return {
    key,
    title: change?.title ?? title,
    url: change?.url ?? url,
    source,
    note: "",
    origin: "program",
    changed: !!change && (change.title !== null || change.url !== null),
    retired: change?.retired ?? false,
    original: { title, url },
    reference: null,
  };
}

function yourItem(reference: Reference): LinkItem {
  return {
    key: `ref:${reference.id}`,
    title: reference.title,
    url: reference.url,
    source: reference.source,
    note: reference.note,
    origin: "yours",
    changed: false,
    retired: false,
    original: null,
    reference,
  };
}

/** Program links first under their own headings, then yours; retired ones set apart. */
function section(
  section: ReferenceSection,
  title: string,
  backLinks: ReferenceSectionGroup["backLinks"],
  open: boolean,
  programGroups: LinkGroup[],
  refs: References,
): ReferenceSectionGroup {
  const yours = refs.references.filter((r) => r.section === section).map(yourItem);
  const all = [...programGroups, { label: "Your links", items: yours }];
  return {
    section,
    title,
    backLinks,
    open,
    groups: all
      .map((group) => ({ ...group, items: group.items.filter((item) => !item.retired) }))
      .filter((group) => group.items.length > 0),
    retired: all.flatMap((group) => group.items.filter((item) => item.retired)),
  };
}

/** Every section of References, in the plan's order: Your plan, each guideline (chosen ones open), General. */
export function referenceSections(chosen: GuidelineId[], refs: References): ReferenceSectionGroup[] {
  const changes = refs.programLinks;
  const planGroups = [...new Set(PLAN_RESOURCES.map((link) => link.group))].map((label) => ({
    label,
    items: PLAN_RESOURCES.filter((link) => link.group === label).map((link) =>
      programItem(link.url, link.title, link.url, link.source ?? "", changes),
    ),
  }));
  const guidelines = GUIDELINES.flatMap((entry) => {
    const content = entry.content;
    if (!content) return [];
    const item = (link: { title: string; url: string; source?: string }) =>
      programItem(link.url, link.title, link.url, link.source ?? "", changes);
    return [
      section(
        `assessment:${entry.id}`,
        entry.shortTitle,
        [{ label: "About this guideline", to: `/assessments/${entry.id}` }],
        chosen.includes(entry.id),
        [
          { label: "References", items: content.references.map(item) },
          { label: "Videos", items: content.videos.map(item) },
          {
            label: "Related guidelines",
            items: content.relatedGuidelines.map((link) =>
              programItem(link.url, `${link.publication}, ${link.title}`, link.url, "", changes),
            ),
          },
        ],
        refs,
      ),
    ];
  });
  return [
    section(
      "plan",
      "Your plan",
      [
        { label: "Map and zones", to: "/map" },
        { label: "Photos", to: "/photos" },
      ],
      true,
      planGroups,
      refs,
    ),
    ...guidelines.filter((s) => s.open),
    ...guidelines.filter((s) => !s.open),
    section("general", "General", [], true, [], refs),
  ];
}

/** What a reference search looks at. */
function itemText(item: LinkItem): string {
  return [item.title, item.source, item.note, item.url ?? ""].join(" ");
}

/** The sections narrowed to a search and, if chosen, one section — empty groups dropped. */
export function findReferences(
  sections: ReferenceSectionGroup[],
  search: string,
  only: ReferenceSection | null,
): ReferenceSectionGroup[] {
  return sections
    .filter((s) => only === null || s.section === only)
    .map((s) => ({
      ...s,
      groups: s.groups
        .map((group) => ({ ...group, items: group.items.filter((item) => matchesWords(itemText(item), search)) }))
        .filter((group) => group.items.length > 0),
      retired: s.retired.filter((item) => matchesWords(itemText(item), search)),
    }))
    .filter((s) => s.groups.length > 0 || s.retired.length > 0 || (only !== null && search.trim() === ""));
}

/** How many links a guideline's References group holds — for its About step. */
export function guidelineLinkCounts(id: GuidelineId, refs: References): { references: number; videos: number; related: number; yours: number } {
  const s = referenceSections([id], refs).find((x) => x.section === `assessment:${id}`);
  const count = (label: string) => s?.groups.find((g) => g.label === label)?.items.length ?? 0;
  return { references: count("References"), videos: count("Videos"), related: count("Related guidelines"), yours: count("Your links") };
}

// ——— Resources: the bibliography ———

export interface Citation {
  id: string;
  key: string;
  group: "plan" | "guidelines" | "readings";
  week?: number;
  authors: string | null;
  year: string | null;
  title: string;
  container?: string;
  edition?: string;
  number?: string;
  publisher: string | null;
  url: string | null;
  note?: string;
  /** For a guideline, its assessment in Groundwork. */
  guideline?: GuidelineId;
  changed: boolean;
  retired: boolean;
  original: { title: string; url: string | null };
}

function citation(entry: Omit<Citation, "key" | "changed" | "retired" | "original">, changes: ProgramLinkChange[]): Citation {
  const key = bibliographyKey(entry.id);
  const change = changes.find((c) => c.of === key);
  return {
    ...entry,
    key,
    title: change?.title ?? entry.title,
    url: change?.url ?? entry.url,
    changed: !!change && (change.title !== null || change.url !== null),
    retired: change?.retired ?? false,
    original: { title: entry.title, url: entry.url },
  };
}

/** The bibliography, in order: the plan, the eight guidelines (template order), the readings by week. */
export function bibliography(refs: References): Citation[] {
  const changes = refs.programLinks;
  const fromCanon = (entry: BibliographyEntry) => citation({ ...entry }, changes);
  const guidelines = GUIDELINES.flatMap((entry) =>
    entry.content
      ? [
          citation(
            {
              id: entry.id,
              group: "guidelines",
              authors: entry.content.authors,
              year: entry.content.published.split(" ").pop() ?? null,
              title: entry.content.title,
              number: entry.content.publication,
              publisher: "Oregon State University Extension Service",
              url: entry.content.url,
              note: "Rural Resource Guidelines series.",
              guideline: entry.id,
            },
            changes,
          ),
        ]
      : [],
  );
  return [
    ...BIBLIOGRAPHY.filter((e) => e.group === "plan").map(fromCanon),
    ...guidelines,
    ...BIBLIOGRAPHY.filter((e) => e.group === "readings")
      .sort((a, b) => (a.week ?? 0) - (b.week ?? 0))
      .map(fromCanon),
  ];
}

/** A citation as one line: "Authors. Year. Title. Edition. Number. Publisher. URL" — leaving out what isn't known. */
export function citationText(c: Citation): string {
  const title = c.container ? `“${c.title}.” In ${c.container}` : c.title;
  return [c.authors, c.year ?? "n.d.", title, c.edition, c.number, c.publisher, c.url]
    .filter((part): part is string => !!part)
    .map((part) => part.replace(/\.$/, ""))
    .join(". ");
}

export function findCitations(citations: Citation[], search: string): Citation[] {
  return citations.filter((c) => matchesWords(citationText(c) + " " + (c.note ?? ""), search));
}

export interface CitedPublication {
  number: string;
  title: string;
  url: string;
  /** The guidelines citing it, with the section on References that lists it. */
  citedIn: GuidelineId[];
}

/**
 * The other OSU publications the guidelines cite — a reference whose title
 * carries a publication number ("… (EM 9184)") — once each, by number.
 */
export function citedPublications(refs: References): CitedPublication[] {
  const found = new Map<string, CitedPublication>();
  for (const s of referenceSections([], refs)) {
    if (!s.section.startsWith("assessment:")) continue;
    const id = s.section.slice("assessment:".length) as GuidelineId;
    for (const item of s.groups.find((g) => g.label === "References")?.items ?? []) {
      const match = /\(((?:EM|EC|PNW|EB|EESC|FS) ?\d+[A-Z]?)\)\s*$/.exec(item.title);
      if (!match || !item.url) continue;
      const number = match[1]!.replace(/^([A-Z]+)(\d)/, "$1 $2");
      const existing = found.get(number);
      if (existing) {
        if (!existing.citedIn.includes(id)) existing.citedIn.push(id);
      } else {
        found.set(number, { number, title: item.title.slice(0, match.index).trim(), url: item.url, citedIn: [id] });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
}
