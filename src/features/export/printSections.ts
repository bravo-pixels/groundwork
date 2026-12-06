import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { guideline, GUIDELINES } from "@/lib/schema/guidelines";

/**
 * Which parts of the plan the print view prints (docs/printing.md). The
 * choice lives in the print view's address — `/print?sections=…&worksheets=…`
 * — so "Print this section" is just a link, and nothing is stored.
 */

/** The plan's own sections, in the template's page order (pp. 1–5). */
const PLAN_SECTIONS = ["cover", "property", "map", "description", "vision"] as const;
type PlanSectionId = (typeof PLAN_SECTIONS)[number];

/**
 * After the assessment summaries: goals (p. 10), priority actions with their
 * plan (pp. 11–12), the project record (p. 13), project monitoring (pp. 14–15),
 * then the timeline (docs/timeline.md), the annual reviews and field notes (app additions — docs/annual-review.md,
 * docs/field-notes.md).
 */
const PLAN_LATER_SECTIONS = ["goals", "actions", "record", "monitoring", "timeline", "reviews", "notes", "contacts", "references", "attachments", "resources"] as const;
type PlanLaterSectionId = (typeof PLAN_LATER_SECTIONS)[number];

/** The photo points, one sheet each in the shape of the template's p. 14, after the summaries. */
export const PHOTO_POINTS = "photo-points";

/** A printable section: one of the plan's own, a guideline's summary page (pp. 6–9), or the photo points. */
export type PrintSectionId = PlanSectionId | GuidelineId | PlanLaterSectionId | typeof PHOTO_POINTS;

export interface PrintOption<Id extends string> {
  id: Id;
  label: string;
}

const PLAN_SECTION_LABELS: Record<PlanSectionId, string> = {
  cover: "Cover page",
  property: "Property information",
  map: "Map and zones",
  description: "Property description",
  vision: "Long-term vision",
};

const PLAN_LATER_SECTION_LABELS: Record<PlanLaterSectionId, string> = {
  goals: "Major goals",
  actions: "Priority actions",
  record: "Project record",
  monitoring: "Project monitoring",
  timeline: "Timeline",
  reviews: "Annual reviews",
  notes: "Field notes",
  contacts: "Contacts",
  references: "References",
  attachments: "Attachments",
  resources: "Resources",
};

export interface PrintChoice {
  sections: PrintSectionId[];
  /** Guidelines whose filled-in worksheets print as an appendix, after the plan. */
  worksheets: GuidelineId[];
  /**
   * Whether photos print at the end of their section (description, zones,
   * summaries). On unless turned off — photos use a lot of ink.
   */
  sectionPhotos: boolean;
}

/** In the template's order: the plan's own sections, then each chosen guideline's summary. */
function chosenInTemplateOrder(chosen: GuidelineId[]): GuidelineId[] {
  return GUIDELINES.map((entry) => entry.id).filter((id) => chosen.includes(id));
}

/**
 * What can be printed for a property that has chosen these guidelines. Every
 * chosen guideline has a summary page, even one whose worksheets aren't in
 * Groundwork yet (it prints blank, for writing in); only guidelines with
 * worksheets can add them as an appendix.
 */
export function printOptions(chosen: GuidelineId[]): {
  sections: PrintOption<PrintSectionId>[];
  worksheets: PrintOption<GuidelineId>[];
} {
  const guidelines = chosenInTemplateOrder(chosen).map(guideline);
  return {
    sections: [
      ...PLAN_SECTIONS.map((id) => ({ id, label: PLAN_SECTION_LABELS[id] })),
      ...guidelines.map((entry) => ({ id: entry.id, label: `${entry.shortTitle} summary` })),
      ...PLAN_LATER_SECTIONS.map((id) => ({ id, label: PLAN_LATER_SECTION_LABELS[id] })),
      { id: PHOTO_POINTS, label: "Photo points" },
    ],
    worksheets: guidelines
      .filter((entry) => entry.content)
      .map((entry) => ({ id: entry.id, label: `${entry.shortTitle} worksheets` })),
  };
}

/**
 * The choice an address asks for, in template order, keeping only what can
 * be printed. With no `sections` given, everything prints — except the
 * property description when nothing has been written in it (it's an optional
 * section), photo points, annual reviews, field notes or contacts when there are none, and
 * References, Attachments and Resources, which print only when ticked. No `worksheets` means no
 * appendix; `photos=none` leaves photos out of their sections.
 */
export function readPrintChoice(
  params: URLSearchParams,
  chosen: GuidelineId[],
  has: { description: boolean; photoPoints: boolean; reviews: boolean; notes: boolean; contacts: boolean },
): PrintChoice {
  const options = printOptions(chosen);
  const listed = (name: string) => params.get(name)?.split(",").filter(Boolean);

  const askedSections = listed("sections");
  const sections = options.sections
    .map((option) => option.id)
    .filter((id) => {
      if (askedSections) return askedSections.includes(id);
      if (id === "description") return has.description;
      if (id === PHOTO_POINTS) return has.photoPoints;
      if (id === "reviews") return has.reviews;
      if (id === "notes") return has.notes;
      if (id === "contacts") return has.contacts;
      // Long lists of links: printed only when ticked (docs/margin-objects.md, Decision G1).
      if (id === "references" || id === "resources" || id === "attachments") return false;
      // A working list, not part of the paper template: printed only when ticked (docs/timeline.md).
      if (id === "timeline") return false;
      return true;
    });
  const askedWorksheets = listed("worksheets") ?? [];
  const worksheets = options.worksheets.map((option) => option.id).filter((id) => askedWorksheets.includes(id));
  return { sections, worksheets, sectionPhotos: params.get("photos") !== "none" };
}

/** The print view's address for a choice. */
export function printPath(choice: Partial<PrintChoice>): string {
  const params = new URLSearchParams();
  if (choice.sections) params.set("sections", choice.sections.join(","));
  if (choice.worksheets?.length) params.set("worksheets", choice.worksheets.join(","));
  if (choice.sectionPhotos === false) params.set("photos", "none");
  const search = params.toString().replace(/%2C/g, ",");
  return search ? `/print?${search}` : "/print";
}

/**
 * The print link for a page of the app: on Overview, the whole plan; on a
 * section's page, that section ("Print this section" — the property page is
 * the cover and property information; values print with the vision); on an
 * assessment, its summary with its worksheets. `null` where nothing fits.
 */
export function printLinkFor(pathname: string, chosen: GuidelineId[]): { label: string; to: string } | null {
  const section = (sections: PrintSectionId[], worksheets: GuidelineId[] = []) => ({
    label: "Print this section",
    to: printPath({ sections, worksheets }),
  });
  const [first, second] = pathname.split("/").filter(Boolean);
  switch (first) {
    case undefined:
      return { label: "Print plan", to: printPath({}) };
    case "property":
      return section(["cover", "property"]);
    case "map":
      // A zone's page is a working view, not part of the paper plan (docs/related-items.md).
      return second ? null : section(["map"]);
    case "description":
      return section(["description"]);
    case "vision":
    case "values":
      return section(["vision"]);
    case "goals":
      return section(["goals"]);
    case "actions":
      return section(["actions", "monitoring"]);
    case "project-record":
      return section(["record"]);
    case "notes":
      return section(["notes"]);
    case "timeline":
      return section(["timeline"]);
    case "contacts":
      return section(["contacts"]);
    case "references":
      return section(["references"]);
    case "resources":
      return section(["resources"]);
    case "attachments":
      return section(["attachments"]);
    case "review":
      return section(["reviews"]);
    case "photos":
      return { label: "Print photo points", to: printPath({ sections: [PHOTO_POINTS] }) };
    case "assessments": {
      const ids = chosenInTemplateOrder(chosen);
      if (!second) return ids.length ? { label: "Print assessment summaries", to: printPath({ sections: ids }) } : null;
      if (!ids.some((id) => id === second)) return null;
      const id = second as GuidelineId;
      return { label: "Print this assessment", to: printPath({ sections: [id], worksheets: guideline(id).content ? [id] : [] }) };
    }
    default:
      return null;
  }
}
