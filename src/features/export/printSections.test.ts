import { describe, expect, it } from "vitest";
import { printLinkFor, printOptions, printPath, readPrintChoice } from "./printSections";

const params = (search: string) => new URLSearchParams(search);
const NOTHING = { description: false, photoPoints: false, reviews: false, notes: false, contacts: false };

describe("printOptions", () => {
  it("lists the plan's sections, then each chosen guideline's summary in template order", () => {
    const { sections } = printOptions(["economics", "water", "soils", "forests", "wildfire"]);
    expect(sections.map((s) => s.id)).toEqual([
      "cover",
      "property",
      "map",
      "description",
      "vision",
      "forests",
      "wildfire",
      "soils",
      "water",
      "economics",
      "goals",
      "actions",
      "record",
      "monitoring",
      "timeline",
      "reviews",
      "notes",
      "contacts",
      "references",
      "attachments",
      "resources",
      "photo-points",
    ]);
  });

  it("offers each chosen guideline's worksheets, in template order", () => {
    const { worksheets } = printOptions(["wildfire", "forests"]);
    expect(worksheets.map((w) => w.id)).toEqual(["forests", "wildfire"]);
  });
});

describe("readPrintChoice", () => {
  it("prints everything but an empty description, and no worksheets, when nothing is asked", () => {
    expect(readPrintChoice(params(""), ["soils"], NOTHING)).toEqual({
      sections: ["cover", "property", "map", "vision", "soils", "goals", "actions", "record", "monitoring"],
      worksheets: [],
      sectionPhotos: true,
    });
    expect(readPrintChoice(params(""), ["soils"], { ...NOTHING, description: true }).sections).toContain("description");
  });

  it("keeps only what can be printed, in template order", () => {
    const choice = readPrintChoice(params("sections=soils,vision,riparian,nonsense&worksheets=soils,wildfire"), ["soils"], NOTHING);
    expect(choice).toEqual({ sections: ["vision", "soils"], worksheets: ["soils"], sectionPhotos: true });
  });

  it("prints an empty description when it's asked for", () => {
    expect(readPrintChoice(params("sections=description"), [], NOTHING).sections).toEqual(["description"]);
  });

  it("prints photo points last, after goals, actions, the record and monitoring, when there are any, unless left out", () => {
    const withPoints = { description: false, photoPoints: true, reviews: false, notes: false, contacts: false };
    expect(readPrintChoice(params(""), ["soils"], withPoints).sections.slice(-3)).toEqual(["record", "monitoring", "photo-points"]);
    expect(readPrintChoice(params("sections=photo-points"), [], NOTHING).sections).toEqual(["photo-points"]);
  });

  it("prints annual reviews, after monitoring, only when there are any", () => {
    expect(readPrintChoice(params(""), [], NOTHING).sections).not.toContain("reviews");
    const withReviews = readPrintChoice(params(""), [], { ...NOTHING, reviews: true }).sections;
    expect(withReviews.slice(-2)).toEqual(["monitoring", "reviews"]);
    // The timeline is a working list, printed only when ticked.
    expect(readPrintChoice(params(""), [], NOTHING).sections).not.toContain("timeline");
    expect(readPrintChoice(params("sections=timeline"), [], NOTHING).sections).toEqual(["timeline"]);
    expect(printLinkFor("/review/2026", [])?.to).toBe("/print?sections=reviews");
    const withNotes = readPrintChoice(params(""), [], { ...NOTHING, reviews: true, notes: true }).sections;
    expect(withNotes.slice(-2)).toEqual(["reviews", "notes"]);
    expect(readPrintChoice(params(""), [], NOTHING).sections).not.toContain("notes");
    expect(printLinkFor("/notes", [])?.to).toBe("/print?sections=notes");
    expect(readPrintChoice(params(""), [], { ...NOTHING, contacts: true }).sections.slice(-1)).toEqual(["contacts"]);
    expect(printLinkFor("/contacts", [])?.to).toBe("/print?sections=contacts");
    // References and Resources are long: printed only when asked for.
    const everything = { description: true, photoPoints: true, reviews: true, notes: true, contacts: true };
    expect(readPrintChoice(params(""), [], everything).sections).not.toContain("references");
    expect(readPrintChoice(params("sections=references,resources"), [], NOTHING).sections).toEqual(["references", "resources"]);
    expect(printLinkFor("/resources", [])?.to).toBe("/print?sections=resources");
    expect(readPrintChoice(params(""), [], everything).sections).not.toContain("attachments");
    expect(printLinkFor("/attachments", [])?.to).toBe("/print?sections=attachments");
  });

  it("leaves photos out of their sections when asked", () => {
    expect(readPrintChoice(params("photos=none"), [], NOTHING).sectionPhotos).toBe(false);
  });
});

describe("printPath", () => {
  it("round-trips through readPrintChoice", () => {
    const path = printPath({ sections: ["vision", "forests"], worksheets: ["forests"], sectionPhotos: false });
    expect(path).toBe("/print?sections=vision,forests&worksheets=forests&photos=none");
    expect(readPrintChoice(params(path.split("?")[1]!), ["forests"], { description: true, photoPoints: false, reviews: false, notes: false, contacts: false })).toEqual({
      sections: ["vision", "forests"],
      worksheets: ["forests"],
      sectionPhotos: false,
    });
  });

  it("is the whole plan with no choice", () => {
    expect(printPath({})).toBe("/print");
  });
});

describe("printLinkFor", () => {
  it("prints the whole plan from Overview", () => {
    expect(printLinkFor("/", [])).toEqual({ label: "Print plan", to: "/print" });
  });

  it("prints a section from its page", () => {
    expect(printLinkFor("/property", [])?.to).toBe("/print?sections=cover,property");
    expect(printLinkFor("/values", [])?.to).toBe("/print?sections=vision");
    expect(printLinkFor("/goals", [])?.to).toBe("/print?sections=goals");
    expect(printLinkFor("/actions/some-id", [])?.to).toBe("/print?sections=actions,monitoring");
    expect(printLinkFor("/project-record", [])?.to).toBe("/print?sections=record");
    expect(printLinkFor("/photos/north-gate", [])).toEqual({ label: "Print photo points", to: "/print?sections=photo-points" });
  });

  it("prints an assessment's summary with its worksheets", () => {
    expect(printLinkFor("/assessments/soils/review", ["soils"])?.to).toBe("/print?sections=soils&worksheets=soils");
    expect(printLinkFor("/assessments/wildfire", ["wildfire"])?.to).toBe("/print?sections=wildfire&worksheets=wildfire");
    expect(printLinkFor("/assessments/soils", [])).toBeNull();
    expect(printLinkFor("/assessments", ["water", "forests"])?.to).toBe("/print?sections=forests,water");
  });
});
