import { describe, expect, it } from "vitest";
import { matchesWords } from "./search";

describe("matchesWords", () => {
  it("needs every word, in any order, ignoring case and accents", () => {
    expect(matchesWords("Jackson SWCD district conservationist", "swcd JACKSON")).toBe(true);
    expect(matchesWords("Zoë Field", "zoe")).toBe(true);
    expect(matchesWords("Jackson SWCD", "swcd forester")).toBe(false);
    expect(matchesWords("anything", "  ")).toBe(true);
  });
});
