import { describe, expect, it } from "vitest";
import economicsJson from "../../../program-resources/assessments/economics.json";
import forestsJson from "../../../program-resources/assessments/forests.json";
import riparianJson from "../../../program-resources/assessments/riparian.json";
import wildfireJson from "../../../program-resources/assessments/wildfire.json";
import waterJson from "../../../program-resources/assessments/water.json";
import pasturesJson from "../../../program-resources/assessments/pastures.json";
import soilsJson from "../../../program-resources/assessments/soils.json";
import wildlifeJson from "../../../program-resources/assessments/wildlife.json";
import { AssessmentGuidelineSchema, type AssessmentGuideline } from "./assessmentGuideline";

/**
 * Each transcription, once checked against its publication (see
 * docs/sources.md), is guarded against accidental edits: every section in
 * order with its printed number of rows, its answer scale, and which rows
 * read as concerns.
 */

/** [section title, scale or "records" or "questions", answerable rows / fields / boxes] per worksheet. */
function shape(guideline: AssessmentGuideline) {
  return guideline.worksheets.map((worksheet) => ({
    worksheet: worksheet.id,
    sections: worksheet.sections.map((section) =>
      section.kind === "records"
        ? [section.title, "records", section.fields.length]
        : section.kind === "questions"
          ? [section.title, "questions", section.questions.flatMap((q) => q.parts ?? [q]).length]
          : [section.title, section.scale, section.rows.filter((row) => "id" in row).length],
    ),
  }));
}

function concernIds(guideline: AssessmentGuideline) {
  return guideline.worksheets
    .flatMap((worksheet) => worksheet.sections)
    .flatMap((section) => (section.kind === "checklist" ? section.rows : []))
    .flatMap((row) => ("reads" in row && row.reads === "concern-if-yes" ? [row.id] : []));
}

describe("wildlife.json (EM 9250)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(wildlifeJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on Worksheets 1 and 2", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Inventory of species", "yes-no", 3],
          ["Habitat types present", "yes-no", 9],
          ["Water sources", "yes-no", 5],
          ["Food sources", "yes-no", 6],
          ["Shelter or cover", "yes-no", 10],
        ],
      },
      {
        worksheet: "management",
        sections: [
          ["Log and identify wildlife", "practice", 3],
          ["Identify your goals", "practice", 4],
          ["Inventory your resources", "practice", 4],
          ["Water source management practices", "practice", 7],
          ["Food source management practices", "practice", 4],
          ["Create shelter or cover", "practice", 8],
          ["Provide space", "practice", 3],
          ["Follow the rules", "yes-no", 4],
        ],
      },
    ]);
  });

  it("asks the p. 7 review: prioritized concerns, overall condition, topics", () => {
    expect(parsed.success && Object.keys(parsed.data.review ?? {}).sort()).toEqual([
      "afterWorksheet",
      "concerns",
      "investigate",
      "overallCondition",
    ]);
    expect(parsed.success && parsed.data.review?.concerns?.prioritize).toBe(true);
  });

  it("marks exactly the two Worksheet 1 items that are concerns when answered yes", () => {
    expect(parsed.success && concernIds(parsed.data)).toEqual(["invasive-problem-areas", "water-disturbance"]);
  });
});

describe("pastures.json (EM 9303)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(pasturesJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on Worksheets 1 and 2", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Production objectives: What is the purpose of your pasture?", "yes-no", 4],
          ["Forage: What is the existing forage like?", "yes-no", 3],
          ["Weeds: Are any of these concerns present?", "yes-no", 2],
          ["Infrastructure: What is the current state of fences, irrigation systems, etc.?", "yes-no", 8],
          ["Environment: Is there the potential for negative impacts?", "yes-no", 7],
        ],
      },
      {
        worksheet: "management",
        sections: [
          ["Improve or preserve soil health", "practice", 6],
          ["Manage forage use and production", "practice", 6],
          ["Use integrated pest management to fight weeds", "practice", 3],
          ["Improve infrastructure to manage livestock and equipment", "practice", 12],
          ["Suggestions for maintaining water quality and wildlife habitat", "practice", 8],
          ["Follow the rules: Do your practices comply?", "practice", 2],
        ],
      },
    ]);
  });

  it("asks the p. 6 review: healthy conditions, concerns (not prioritized), overall condition, topics", () => {
    const review = parsed.success ? parsed.data.review : undefined;
    expect(Object.keys(review ?? {}).sort()).toEqual([
      "afterWorksheet",
      "concerns",
      "healthy",
      "investigate",
      "overallCondition",
    ]);
    expect(review?.concerns?.prioritize).toBe(false);
  });

  it("reads every Worksheet 1 item as a concern except the production objectives", () => {
    const concerns = parsed.success ? concernIds(parsed.data) : [];
    expect(concerns).toHaveLength(20);
    expect(concerns.some((id) => id.startsWith("purpose-"))).toBe(false);
  });
});

describe("soils.json (EM 9304)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(soilsJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section printed on Worksheets 1 and 2, with “Soil type” as a fill-in table", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Beneficial uses of my soil", "yes-no", 10],
          ["Soil type", "records", 2],
          ["Evaluate soil quality. Are any of these concerns present?", "yes-no", 10],
        ],
      },
      {
        worksheet: "management",
        sections: [
          ["Know your soil", "practice", 5],
          ["Protect your soil", "practice", 7],
          ["Feed your soil", "practice", 8],
        ],
      },
    ]);
  });

  it("has no review — the publication goes straight from the worksheets to Results", () => {
    expect(parsed.success && parsed.data.review).toBeUndefined();
    expect(parsed.success && parsed.data.conditionsWorksheet).toBe("resource");
  });

  it("keeps Worksheet 2’s closing list as a prompt for the follow-up actions", () => {
    expect(parsed.success && parsed.data.worksheets[1]?.closingPrompt).toMatch(/^Review the “need to do”/);
  });

  it("adds the plan template’s soil map units box, beside the soil types", () => {
    expect(parsed.success && parsed.data.summaryBoxes).toEqual([
      expect.objectContaining({ id: "soil-map-units", showsRecordsFrom: "soil-type" }),
    ]);
  });

  it("reads every soil-quality item as a concern, and the beneficial uses as neither", () => {
    expect(parsed.success && concernIds(parsed.data)).toHaveLength(10);
  });
});

describe("economics.json (EM 9315)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(economicsJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section printed on its one worksheet, with “Personal resources” as written questions", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Values and vision", "yes-no", 25],
          ["Land characteristics and resources", "yes-no", 4],
          ["Infrastructure", "yes-no", 2],
          ["Natural resources", "yes-no", 7],
          ["Personal resources", "questions", 10],
        ],
      },
    ]);
  });

  it("has no review, and draws conditions from its worksheet", () => {
    expect(parsed.success && parsed.data.review).toBeUndefined();
    expect(parsed.success && parsed.data.conditionsWorksheet).toBe("resource");
  });

  it("reads zoning, upkeep and natural-resource issues as concerns, and values as neither", () => {
    expect(parsed.success && concernIds(parsed.data)).toEqual([
      "zoning-questions",
      "special-assessment",
      "other-regulations",
      "land-other",
      "maintenance-upgrades",
      "issues-water",
      "issues-forest",
      "issues-wildfire",
      "issues-wildlife",
      "issues-pasture",
      "issues-soil",
      "issues-other",
    ]);
  });

  it("links each natural resource row to the assessments it asks about", () => {
    const rows = parsed.success
      ? parsed.data.worksheets[0]!.sections.flatMap((s) => (s.kind === "checklist" ? s.rows : []))
      : [];
    const links = Object.fromEntries(
      rows.flatMap((row) => ("id" in row && row.guidelines ? [[row.id, row.guidelines]] : [])),
    );
    expect(links).toEqual({
      "issues-water": ["water", "riparian"],
      "issues-forest": ["forests"],
      "issues-wildfire": ["wildfire"],
      "issues-wildlife": ["wildlife"],
      "issues-pasture": ["pastures"],
      "issues-soil": ["soils"],
    });
  });

  it("offers p. 8’s three goal questions and six example goals", () => {
    expect(parsed.success && parsed.data.goalPrompts?.questions).toHaveLength(3);
    expect(parsed.success && parsed.data.goalPrompts?.examples).toHaveLength(6);
  });
});

describe("forests.json (EM 9245)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(forestsJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on Worksheets 1 and 2, with the main tree species as a fill-in list", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Species mix", "yes-no", 6],
          ["Main tree species", "records", 1],
          ["Slope aspect", "records", 2],
          ["Aspect", "yes-no", 1],
          ["Terrain", "yes-no", 3],
          ["Access", "yes-no", 2],
          ["Are any of the following potential concerns present?", "yes-no", 18],
          ["Are any of the following healthy conditions present?", "yes-no", 15],
        ],
      },
      {
        worksheet: "management",
        sections: [
          ["Protect water quality", "practice", 9],
          ["Keep soils healthy", "practice", 4],
          ["Prevent and manage invasive weeds", "practice", 3],
          ["Reduce the threat of fire", "practice", 6],
          ["Maintain healthy trees and forest", "practice", 5],
          ["Reforestation", "practice", 3],
          ["Maintain and improve wildlife habitat", "practice", 4],
          ["Follow the rules", "practice", 2],
        ],
      },
    ]);
  });

  it("records each slope's aspect as one compass direction to another", () => {
    const section = parsed.data?.worksheets[0]!.sections.find((s) => s.id === "slope-aspect");
    const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    expect(section?.kind === "records" && section.fields.map((f) => [f.id, f.options])).toEqual([
      ["from", compass],
      ["to", compass],
    ]);
  });

  it("prints Worksheet 2's columns as “Already present” and “Not applicable”", () => {
    expect(parsed.success && parsed.data.worksheets[1]!.columnLabels).toEqual({
      ongoing: "Already present",
      na: "Not applicable",
    });
  });

  it("asks the p. 11 review: prioritized concerns, healthy conditions, topics — no overall condition", () => {
    const review = parsed.success ? parsed.data.review : undefined;
    expect(Object.keys(review ?? {}).sort()).toEqual(["afterWorksheet", "concerns", "healthy", "investigate"]);
    expect(review?.concerns?.prioritize).toBe(true);
  });

  it("reads the concerns band as concerns, the healthy band as healthy, and the land's description as neither", () => {
    const sections = parsed.success ? parsed.data.worksheets[0]!.sections : [];
    const readings = (id: string) => {
      const section = sections.find((s) => s.id === id);
      return new Set(section?.kind === "checklist" ? section.rows.flatMap((row) => ("reads" in row ? [row.reads] : [])) : []);
    };
    expect(readings("concerns")).toEqual(new Set(["concern-if-yes"]));
    expect(readings("healthy-conditions")).toEqual(new Set(["good-if-yes"]));
    for (const id of ["species-mix", "aspect", "terrain", "access"]) expect(readings(id)).toEqual(new Set(["describes"]));
  });
});

describe("water.json (EM 9243)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(waterJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on Worksheets 1 and 2", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Water sources", "yes-no", 7],
          ["Water rights", "yes-no", 2],
          ["Potable water (assuming well water supply)", "yes-no", 4],
          ["Potable water (assuming a spring)", "yes-no", 5],
          ["Agricultural irrigation water", "yes-no", 6],
          ["Ponds", "yes-no", 4],
          ["Septic systems", "yes-no", 2],
          ["Rainwater harvest system", "yes-no", 4],
          ["Graywater systems", "yes-no", 4],
          ["Stormwater drainage systems", "yes-no", 4],
          ["Infrastructure management", "yes-no", 5],
        ],
      },
      {
        worksheet: "practices",
        sections: [
          ["Potable supply with well water", "practice", 3],
          ["Potable supply with spring water", "practice", 3],
          ["Agricultural irrigation water", "practice", 4],
          ["Ponds", "practice", 4],
          ["Septic systems", "practice", 5],
          ["Rainwater harvest systems", "practice", 2],
          ["Graywater systems", "practice", 1],
          ["Stormwater drainage systems", "practice", 5],
          ["Infrastructure (applies to all systems)", "practice", 5],
          ["Know the rules (applies to all systems)", "practice", 3],
        ],
      },
    ]);
  });

  it("rates the seven systems A–G on the pp. 9–10 scale, which has no “Good”, and asks nothing else", () => {
    const review = parsed.success ? parsed.data.review : undefined;
    expect(Object.keys(review ?? {}).sort()).toEqual(["afterWorksheet", "systems"]);
    expect(review?.systems?.choices).toEqual(["excellent", "fair", "poor", "not-sure"]);
    expect(review?.systems?.systems.map((system) => system.title)).toEqual([
      "Potable water",
      "Irrigation water",
      "Ponds",
      "Wastewater (septic systems, etc.)",
      "Rainwater harvest",
      "Graywater",
      "Stormwater",
    ]);
  });

  it("reads water sources as neither, and only the four problem questions as concerns", () => {
    const rows = parsed.success
      ? parsed.data.worksheets[0]!.sections.flatMap((s) => (s.kind === "checklist" ? s.rows : []))
      : [];
    const with_ = (reads: string) => rows.flatMap((row) => ("reads" in row && row.reads === reads ? [row.id] : []));
    expect(with_("describes")).toHaveLength(7);
    expect(with_("concern-if-yes")).toEqual([
      "pond-nuisance",
      "stormwater-standing",
      "stormwater-erosion",
      "stormwater-contaminants",
    ]);
  });
});

describe("AssessmentGuidelineSchema", () => {
  const valid = AssessmentGuidelineSchema.parse(wildlifeJson);

  it("rejects a row id used twice, which would merge two items' answers", () => {
    const duplicate = structuredClone(wildlifeJson) as { worksheets: { sections: { rows: object[] }[] }[] };
    duplicate.worksheets[1]!.sections[0]!.rows.push({ id: "evidence-of-wildlife", label: "Copy" });
    expect(AssessmentGuidelineSchema.safeParse(duplicate).success).toBe(false);
  });

  it("rejects a yes-no row with no reading", () => {
    const missing = structuredClone(wildlifeJson) as { worksheets: { sections: { rows: { reads?: string }[] }[] }[] };
    delete missing.worksheets[0]!.sections[0]!.rows[0]!.reads;
    expect(AssessmentGuidelineSchema.safeParse(missing).success).toBe(false);
  });

  it("rejects an unknown answer scale", () => {
    const unknown = structuredClone(wildlifeJson) as { worksheets: { sections: { scale: string }[] }[] };
    unknown.worksheets[0]!.sections[0]!.scale = "stars";
    expect(AssessmentGuidelineSchema.safeParse(unknown).success).toBe(false);
  });

  it("rejects a review that doesn't follow the conditions worksheet", () => {
    expect(
      AssessmentGuidelineSchema.safeParse({ ...valid, review: { ...valid.review!, afterWorksheet: "management" } })
        .success,
    ).toBe(false);
  });

  it("rejects a question id that repeats a row id", () => {
    const economics = structuredClone(economicsJson) as unknown as {
      worksheets: { sections: { questions?: { id: string; label: string }[] }[] }[];
    };
    economics.worksheets[0]!.sections[4]!.questions!.push({ id: "own-boss", label: "Copy" });
    expect(AssessmentGuidelineSchema.safeParse(economics).success).toBe(false);
  });

  it("rejects a row linking to its own guideline", () => {
    const economics = structuredClone(economicsJson) as unknown as {
      worksheets: { sections: { rows?: { id?: string; guidelines?: string[] }[] }[] }[];
    };
    economics.worksheets[0]!.sections[3]!.rows![1]!.guidelines = ["economics"];
    expect(AssessmentGuidelineSchema.safeParse(economics).success).toBe(false);
  });

  it("rejects a column label for an answer the worksheet's sections don't use", () => {
    const forests = AssessmentGuidelineSchema.parse(forestsJson);
    const [resource, management] = forests.worksheets;
    const relabelled = { ...resource!, columnLabels: { "need-to-do": "To do" } };
    expect(AssessmentGuidelineSchema.safeParse({ ...forests, worksheets: [relabelled, management!] }).success).toBe(false);
  });

  it("rejects a system drawing on a section the reviewed worksheet doesn't have", () => {
    const water = AssessmentGuidelineSchema.parse(waterJson);
    const systems = water.review!.systems!;
    // "practice-ponds" is on Worksheet 2, not the worksheet the review follows.
    const ponds = { ...systems.systems[2]!, sections: ["practice-ponds"] };
    const review = { ...water.review!, systems: { ...systems, systems: [ponds] } };
    expect(AssessmentGuidelineSchema.safeParse({ ...water, review }).success).toBe(false);
  });

  it("rejects a system listed twice, which would merge two systems' ratings", () => {
    const water = AssessmentGuidelineSchema.parse(waterJson);
    const systems = water.review!.systems!;
    const review = { ...water.review!, systems: { ...systems, systems: [systems.systems[0]!, systems.systems[0]!] } };
    expect(AssessmentGuidelineSchema.safeParse({ ...water, review }).success).toBe(false);
  });

  it("rejects a summary box pointing at a fill-in table that doesn't exist", () => {
    const soils = AssessmentGuidelineSchema.parse(soilsJson);
    const box = { ...soils.summaryBoxes[0]!, showsRecordsFrom: "nope" };
    expect(AssessmentGuidelineSchema.safeParse({ ...soils, summaryBoxes: [box] }).success).toBe(false);
  });
});

describe("riparian.json (EM 9244)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(riparianJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on Worksheets 1 and 2", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "resource",
        sections: [
          ["Stream type: What is your stream like?", "yes-no", 3],
          ["Beneficial uses: Is your stream used for/by these?", "yes-no", 7],
          ["Riparian vegetation/buffer strip: Are these beneficial conditions present?", "yes-no", 5],
          ["Water quality: Are any of these concerns present?", "yes-no", 5],
          ["Streamside area: Are any of these concerns present?", "yes-no", 6],
          ["Infrastructure: Check for these potential concerns", "yes-no", 5],
          ["Follow the rules: Which apply to your stream or riparian area?", "yes-no", 4],
        ],
      },
      {
        worksheet: "management",
        sections: [
          ["Management practices", "practice", 21],
          ["Follow the rules: Do your practices comply?", "yes-no", 4],
        ],
      },
    ]);
  });

  it("rates overall condition on the p. 7 scale, which has no \u201cGood\u201d", () => {
    expect(parsed.success && parsed.data.review?.overallCondition?.choices).toEqual([
      "excellent",
      "fair",
      "poor",
      "not-sure",
    ]);
  });

  it("reads Water quality, Streamside area and Infrastructure as concerns, and nothing else", () => {
    expect(parsed.success && concernIds(parsed.data)).toEqual([
      "signs-of-pollution",
      "muddy-after-storms",
      "muddy-without-storms",
      "heavy-algae",
      "runoff-into-stream",
      "eroding-banks",
      "invasive-species",
      "bare-soil",
      "lawn-to-edge",
      "waste-in-floodplain",
      "stream-incised",
      "buildings-floodplain",
      "buildings-meander",
      "bridges-inadequate",
      "culverts-inadequate",
      "culverts-fish-barrier",
    ]);
  });
});

describe("wildfire.json (EM 9247)", () => {
  const parsed = AssessmentGuidelineSchema.safeParse(wildfireJson);

  it("is a valid guideline", () => {
    expect(parsed.error?.issues).toBeUndefined();
  });

  it("has every section and row printed on the worksheet (pp. 7–8)", () => {
    expect(parsed.success && shape(parsed.data)).toEqual([
      {
        worksheet: "assessment",
        sections: [
          ["Personal wildfire preparedness", "yes-no", 4],
          ["Zone 1: chimney to eaves", "yes-no", 9],
          ["Zone 1: eaves to foundation", "yes-no", 6],
          ["Zone 1: foundation to 5 feet", "yes-no", 5],
          ["Zone 2: 5–30 feet", "yes-no", 7],
          ["Zone 3 and beyond", "yes-no", 4],
          ["Access, water storage, signage", "yes-no", 8],
        ],
      },
    ]);
  });

  it("reads every row as good if yes, has no review, and offers “Not sure” rows as follow-ups", () => {
    expect(parsed.success && concernIds(parsed.data)).toEqual([]);
    expect(parsed.success && parsed.data.review).toBeUndefined();
    expect(parsed.success && parsed.data.results.suggestNotSure).toBe(true);
  });
});
