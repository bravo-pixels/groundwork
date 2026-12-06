import { describe, expect, it } from "vitest";
import { correctLink, restoreLink, retireLink } from "./programLinkChanges";

const original = { title: "Old guide", url: "https://old.example.org/guide" };

describe("changes to program links", () => {
  it("keeps only what differs from the program, and drops a change that undoes itself", () => {
    const corrected = correctLink([], original.url, original, { title: "Old guide", url: "https://new.example.org/guide" });
    expect(corrected).toMatchObject([{ of: original.url, title: null, url: "https://new.example.org/guide", retired: false }]);
    expect(correctLink(corrected, original.url, original, { title: "Old guide", url: original.url })).toEqual([]);
  });

  it("retires and restores, keeping a correction while retired", () => {
    const corrected = correctLink([], original.url, original, { title: "Renamed", url: original.url });
    const retired = retireLink(corrected, original.url);
    expect(retired).toMatchObject([{ title: "Renamed", url: null, retired: true }]);
    expect(restoreLink(retired, original.url)).toEqual([]);
  });

  it("can give an address to an entry that had none", () => {
    expect(correctLink([], "bibliography:x", { title: "A book", url: null }, { title: "A book", url: "https://example.org" })).toMatchObject([
      { of: "bibliography:x", url: "https://example.org", title: null },
    ]);
  });
});
