import { describe, expect, it } from "vitest";
import { toAcres } from "./toAcres";

describe("toAcres", () => {
  it("keeps a blank or untouched line as 'not entered', never 0", () => {
    expect(toAcres("")).toBeNull();
    expect(toAcres(null)).toBeNull();
    expect(toAcres(undefined)).toBeNull();
  });

  it("reads a typed number, including a real 0", () => {
    expect(toAcres("30.5")).toBe(30.5);
    expect(toAcres("0")).toBe(0);
  });
});
