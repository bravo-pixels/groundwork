import { describe, expect, it } from "vitest";
import { VALUES_WORKSHEET, ValuesWorksheetSchema } from "./valuesWorksheet";

// The shipped canon is checked against EM 9335 p. 8 once (see docs/sources.md);
// these tests guard against accidental edits after that.
describe("VALUES_WORKSHEET (program-resources/values-worksheet.json)", () => {
  it("has the 17 topics printed on Worksheet 1", () => {
    expect(VALUES_WORKSHEET.topics).toHaveLength(17);
    expect(VALUES_WORKSHEET.topics[0]?.label).toBe("Real estate investment");
    expect(VALUES_WORKSHEET.topics[16]?.label).toBe("Providing an ecological legacy (conservation)");
  });

  it("has the worksheet's four 'Other:' rows", () => {
    expect(VALUES_WORKSHEET.otherTopicSlots).toBe(4);
  });
});

describe("ValuesWorksheetSchema", () => {
  it("rejects duplicate topic ids, which would merge two topics' answers", () => {
    const result = ValuesWorksheetSchema.safeParse({
      ...VALUES_WORKSHEET,
      topics: [
        { id: "recreation", label: "Recreation" },
        { id: "recreation", label: "Fishing or hunting" },
      ],
    });
    expect(result.success).toBe(false);
  });
});
