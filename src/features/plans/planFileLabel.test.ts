import { describe, expect, it } from "vitest";
import { planFileLabel } from "./planFileLabel";

describe("planFileLabel", () => {
  it("names a property's files in plain words", () => {
    expect(planFileLabel("properties/abc/contacts.json")).toBe("your contacts");
    expect(planFileLabel("groundwork.json")).toBe("the plan's list of properties");
  });

  it("names an assessment by its guideline", () => {
    expect(planFileLabel("properties/abc/assessments/wildfire.json")).toMatch(/^your .+ assessment$/);
    expect(planFileLabel("properties/abc/assessments/unknown.json")).toBe("one of your resource assessments");
  });

  it("falls back for anything else", () => {
    expect(planFileLabel("properties/abc/something.json")).toBe("one of the plan's files");
  });
});
