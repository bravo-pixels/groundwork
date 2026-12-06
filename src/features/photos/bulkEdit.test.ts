import { describe, expect, it } from "vitest";
import type { Photo } from "@/lib/schema/photo";
import { bulkDoneText, bulkUpdates, listText, rangeBetween, tagsOn } from "./bulkEdit";

function photo(id: string, tags: string[], places: string[] = []): Photo {
  return {
    schemaVersion: 1,
    id,
    file: `${id}.jpg`,
    takenOn: { year: 2026 },
    caption: "",
    places,
    tags,
    addedAt: "2026-12-06T00:00:00.000Z",
  };
}

describe("adding tags to several photos", () => {
  it("changes only the photos that don't have them, in any spelling", () => {
    const photos = [photo("a", ["Wildlife"]), photo("b", []), photo("c", ["deer"])];
    expect(bulkUpdates(photos, { kind: "addTags", tags: ["wildlife"] })).toEqual([
      { id: "b", changes: { tags: ["wildlife"] } },
      { id: "c", changes: { tags: ["deer", "wildlife"] } },
    ]);
  });

  it("adds several tags at once, keeping each photo's own", () => {
    expect(bulkUpdates([photo("a", ["oak"])], { kind: "addTags", tags: ["deer", " Oak "] })).toEqual([
      { id: "a", changes: { tags: ["oak", "deer"] } },
    ]);
  });
});

describe("taking tags off several photos", () => {
  it("takes every spelling off, and leaves photos without it alone", () => {
    const photos = [photo("a", ["Wildlife", "deer"]), photo("b", ["oak"])];
    expect(bulkUpdates(photos, { kind: "removeTags", tags: ["wildlife"] })).toEqual([
      { id: "a", changes: { tags: ["deer"] } },
    ]);
  });
});

describe("placing several photos", () => {
  it("adds the places each photo is missing, after its own", () => {
    const photos = [photo("a", [], ["description"]), photo("b", [], ["zone:oak", "description"])];
    expect(bulkUpdates(photos, { kind: "addPlaces", places: ["zone:oak"] })).toEqual([
      { id: "a", changes: { places: ["description", "zone:oak"] } },
    ]);
  });
});

describe("the tags on the selected photos", () => {
  it("lists each once, A–Z, ignoring capitals", () => {
    expect(tagsOn([photo("a", ["oak", "Deer"]), photo("b", ["deer", "creek"])])).toEqual(["creek", "Deer", "oak"]);
  });
});

describe("what the bar says", () => {
  it("joins names in plain English", () => {
    expect(listText(["a"])).toBe("a");
    expect(listText(["a", "b"])).toBe("a and b");
    expect(listText(["a", "b", "c"])).toBe("a, b and c");
  });

  it("says what changed, or that nothing needed to", () => {
    expect(bulkDoneText({ kind: "addTags", tags: ["wildlife"] }, ["wildlife"], 6, 6)).toBe("Added wildlife to 6 photos.");
    expect(bulkDoneText({ kind: "addTags", tags: ["wildlife"] }, ["wildlife"], 2, 3)).toBe(
      "Added wildlife to 2 photos. The other one had it already.",
    );
    expect(bulkDoneText({ kind: "removeTags", tags: ["a", "b"] }, ["a", "b"], 1, 4)).toBe(
      "Took a and b off 1 photo. The other 3 didn't have them.",
    );
    expect(bulkDoneText({ kind: "addPlaces", places: ["zone:oak"] }, ["Oak woodland (zone)"], 2, 4)).toBe(
      "Put 2 photos in Oak woodland (zone). The other 2 were there already.",
    );
    expect(bulkDoneText({ kind: "addTags", tags: ["oak"] }, ["oak"], 0, 2)).toBe("They all had oak already.");
    expect(bulkDoneText({ kind: "removeTags", tags: ["oak"] }, ["oak"], 0, 2)).toBe("None of them had oak.");
  });
});

describe("a Shift-click range", () => {
  const order = ["a", "b", "c", "d"];
  it("runs from the last photo ticked to this one, either way", () => {
    expect(rangeBetween(order, "b", "d")).toEqual(["b", "c", "d"]);
    expect(rangeBetween(order, "d", "b")).toEqual(["b", "c", "d"]);
  });
  it("is just this photo with nothing ticked before", () => {
    expect(rangeBetween(order, null, "c")).toEqual(["c"]);
    expect(rangeBetween(order, "gone", "c")).toEqual(["c"]);
  });
});
