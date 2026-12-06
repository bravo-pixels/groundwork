import { describe, expect, it } from "vitest";
import { guideline } from "@/lib/schema/guidelines";
import { BIBLIOGRAPHY, PLAN_RESOURCES } from "@/lib/schema/programResources";
import { emptyReferences, newReference, type References } from "@/lib/schema/references";
import {
  bibliography,
  citationText,
  citedPublications,
  findCitations,
  findReferences,
  guidelineLinkCounts,
  referenceSections,
} from "./referenceLinks";

const WILDFIRE = guideline("wildfire").content!;
const firstRef = WILDFIRE.references[0]!;

function refs(changes: Partial<References> = {}): References {
  return { ...emptyReferences(), ...changes };
}

describe("References sections", () => {
  it("run Your plan, chosen guidelines, the rest, then General", () => {
    const sections = referenceSections(["wildfire", "forests"], refs());
    expect(sections.map((s) => s.section)).toEqual([
      "plan",
      "assessment:forests",
      "assessment:wildfire",
      "assessment:wildlife",
      "assessment:riparian",
      "assessment:soils",
      "assessment:pastures",
      "assessment:water",
      "assessment:economics",
      "general",
    ]);
    expect(sections.filter((s) => s.open).map((s) => s.section)).toEqual(["plan", "assessment:forests", "assessment:wildfire", "general"]);
    expect(sections[0]!.groups.flatMap((g) => g.items)).toHaveLength(PLAN_RESOURCES.length);
    const wildfire = sections.find((s) => s.section === "assessment:wildfire")!;
    expect(wildfire.groups.find((g) => g.label === "References")!.items).toHaveLength(WILDFIRE.references.length);
    expect(wildfire.backLinks[0]!.to).toBe("/assessments/wildfire");
  });

  it("apply your corrections and retirements, and add your own links", () => {
    const mine = newReference("Firewise USA", { section: "assessment:wildfire", url: "https://www.nfpa.org/firewise" });
    const sections = referenceSections(
      ["wildfire"],
      refs({
        references: [mine],
        programLinks: [
          { of: firstRef.url, url: "https://example.org/moved", title: null, retired: false, updatedAt: "2026-11-06T00:00:00.000Z" },
          { of: WILDFIRE.references[1]!.url, url: null, title: null, retired: true, updatedAt: "2026-11-06T00:00:00.000Z" },
        ],
      }),
    );
    const wildfire = sections.find((s) => s.section === "assessment:wildfire")!;
    const items = wildfire.groups.find((g) => g.label === "References")!.items;
    expect(items[0]).toMatchObject({ title: firstRef.title, url: "https://example.org/moved", changed: true, original: { url: firstRef.url } });
    expect(items).toHaveLength(WILDFIRE.references.length - 1);
    expect(wildfire.retired.map((i) => i.key)).toEqual([WILDFIRE.references[1]!.url]);
    expect(wildfire.groups[wildfire.groups.length - 1]).toMatchObject({ label: "Your links", items: [{ title: "Firewise USA", origin: "yours" }] });
    expect(guidelineLinkCounts("wildfire", refs({ references: [mine] }))).toMatchObject({
      references: WILDFIRE.references.length,
      yours: 1,
    });
  });

  it("narrow to a search and a section", () => {
    const sections = referenceSections(["wildfire"], refs());
    const found = findReferences(sections, "landmapper", null);
    expect(found.map((s) => s.section)).toEqual(["plan"]);
    expect(found[0]!.groups.flatMap((g) => g.items).map((i) => i.title)).toEqual(["Landmapper"]);
    expect(findReferences(sections, "", "general").map((s) => s.section)).toEqual(["general"]);
  });
});

describe("the bibliography", () => {
  it("runs the plan, the eight guidelines, then the readings by week", () => {
    const list = bibliography(refs());
    expect(list[0]!.id).toBe("em9335");
    expect(list.filter((c) => c.group === "guidelines")).toHaveLength(8);
    const weeks = list.filter((c) => c.group === "readings").map((c) => c.week!);
    expect(weeks).toEqual([...weeks].sort((a, b) => a - b));
    expect(list).toHaveLength(BIBLIOGRAPHY.length + 8);
  });

  it("formats a citation from what's known, and takes a corrected link", () => {
    const list = bibliography(
      refs({ programLinks: [{ of: "bibliography:sudden-oak-death", url: "https://catalog.extension.oregonstate.edu/em9208", title: null, retired: false, updatedAt: "2026-11-06T00:00:00.000Z" }] }),
    );
    const kimmerer = list.find((c) => c.id === "kimmerer-skywoman")!;
    expect(citationText(kimmerer)).toBe(
      "Robin Wall Kimmerer. 2013. “Skywoman Falling.” In Braiding Sweetgrass: Indigenous Wisdom, Scientific Knowledge, and the Teachings of Plants. Milkweed Editions",
    );
    expect(citationText(list.find((c) => c.id === "plants-poisonous-to-livestock")!)).toBe(
      "n.d. Plants Poisonous to Livestock and Management. Presentation",
    );
    expect(list.find((c) => c.id === "sudden-oak-death")).toMatchObject({ url: "https://catalog.extension.oregonstate.edu/em9208", changed: true });
    expect(findCitations(list, "leopold almanac").map((c) => c.id)).toEqual(["leopold-land-ethic"]);
  });

  it("gathers the OSU publications the guidelines cite, once each", () => {
    const cited = citedPublications(refs());
    expect(cited.find((c) => c.number === "EM 9184")).toMatchObject({ citedIn: expect.arrayContaining(["wildfire"]) });
    expect(new Set(cited.map((c) => c.number)).size).toBe(cited.length);
  });
});
