import { describe, expect, it } from "vitest";
import { PhotoSchema, type Photo } from "@/lib/schema/photo";
import {
  byTag,
  hasTag,
  photosTagged,
  tagKey,
  tagsWithPhotos,
  tagSuggestions,
  tidyTag,
  withoutTag,
  withTag,
} from "./photoTags";

function photo(id: string, tags: string[], year = 2026): Photo {
  return {
    schemaVersion: 1,
    id,
    file: `${id}.jpg`,
    takenOn: { year },
    caption: "",
    places: [],
    tags,
    addedAt: "2026-12-05T00:00:00.000Z",
  };
}

describe("a tag", () => {
  it("matches ignoring capitals, accents and extra spaces", () => {
    expect(tagKey("  Élan  Vital ")).toBe("elan vital");
    expect(hasTag(["Wildlife"], "wildlife")).toBe(true);
    expect(tidyTag("  old   prints ")).toBe("old prints");
  });

  it("is added once, in its first spelling, and never empty", () => {
    expect(withTag(["Wildlife"], "wildlife")).toEqual(["Wildlife"]);
    expect(withTag(["Wildlife"], " deer ")).toEqual(["Wildlife", "deer"]);
    expect(withTag(["Wildlife"], "   ")).toEqual(["Wildlife"]);
  });

  it("is taken off in any spelling", () => {
    expect(withoutTag(["Wildlife", "deer"], "WILDLIFE")).toEqual(["deer"]);
  });
});

describe("a photo's saved tags", () => {
  it("default to none for sidecars written before tags", () => {
    const old = { schemaVersion: 1, id: "a", file: "a.jpg", takenOn: null, caption: "", places: [], addedAt: "2026-10-26T00:00:00.000Z" };
    expect(PhotoSchema.parse(old).tags).toEqual([]);
  });

  it("refuse an empty tag", () => {
    expect(PhotoSchema.safeParse({ ...photo("a", []), tags: ["  "] }).success).toBe(false);
  });
});

describe("the plan's tags", () => {
  const photos = [photo("a", ["Wildlife", "deer"]), photo("b", ["wildlife"]), photo("c", ["wildlife", "erosion"]), photo("d", [])];

  it("are listed A–Z with counts, in the spelling most photos use", () => {
    expect(tagsWithPhotos(photos)).toEqual([
      { tag: "deer", key: "deer", count: 1 },
      { tag: "erosion", key: "erosion", count: 1 },
      { tag: "wildlife", key: "wildlife", count: 3 },
    ]);
  });

  it("are suggested by what's typed, starting matches first, without the photo's own", () => {
    const all = tagsWithPhotos(photos);
    expect(tagSuggestions(all, [], "").map((entry) => entry.tag)).toEqual([]);
    expect(tagSuggestions(all, [], "e").map((entry) => entry.tag)).toEqual(["erosion", "wildlife", "deer"]);
    expect(tagSuggestions(all, ["Erosion"], "e").map((entry) => entry.tag)).toEqual(["wildlife", "deer"]);
  });

  it("narrow to photos with every chosen tag", () => {
    expect(photosTagged(photos, []).length).toBe(4);
    expect(photosTagged(photos, ["WILDLIFE"]).map((p) => p.id)).toEqual(["a", "b", "c"]);
    expect(photosTagged(photos, ["wildlife", "erosion"]).map((p) => p.id)).toEqual(["c"]);
  });

  it("arrange photos one group per tag, a photo in each of its groups, untagged last", () => {
    const groups = byTag([photo("old", ["wildlife"], 1990), ...photos]);
    expect(groups.map((group) => [group.heading, group.photos.map((p) => p.id)])).toEqual([
      ["deer", ["a"]],
      ["erosion", ["c"]],
      ["wildlife", ["a", "b", "c", "old"]],
      ["No tags", ["d"]],
    ]);
  });
});
