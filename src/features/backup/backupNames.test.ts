import { describe, expect, it } from "vitest";
import { backupFileName, findPlanRoot, restoredFolderName } from "./backupNames";

describe("backupFileName", () => {
  const now = new Date(2026, 10, 3);

  it("names the date and the property", () => {
    expect(backupFileName("Oak Hollow", now)).toBe("Groundwork backup 2026-11-03 Oak Hollow.zip");
  });

  it("keeps only characters every system allows", () => {
    expect(backupFileName('Peñasco: "north/south" farm', now)).toBe("Groundwork backup 2026-11-03 Penasco north south farm.zip");
  });

  it("leaves the name out when nothing usable is left", () => {
    expect(backupFileName("???", now)).toBe("Groundwork backup 2026-11-03.zip");
  });
});

describe("restoredFolderName", () => {
  it("is the zip's name without its extension", () => {
    expect(restoredFolderName("/Users/a/Groundwork backup 2026-11-03 Oak Hollow.ZIP")).toBe("Groundwork backup 2026-11-03 Oak Hollow");
  });

  it("handles Windows paths", () => {
    expect(restoredFolderName("C:\\Backups\\my plan.zip")).toBe("my plan");
  });

  it("falls back when nothing usable is left", () => {
    expect(restoredFolderName("/a/???.zip")).toBe("Restored plan");
  });
});

describe("findPlanRoot", () => {
  it("finds a plan at the top", () => {
    expect(findPlanRoot(["groundwork.json", "properties/p1/property.json"])).toBe("");
  });

  it("finds a plan in one top folder", () => {
    expect(findPlanRoot(["My backup/groundwork.json", "My backup/properties/p1/property.json"])).toBe("My backup");
  });

  it("ignores what Finder adds", () => {
    expect(findPlanRoot(["__MACOSX/groundwork.json", "__MACOSX/a/groundwork.json", "plan/", "plan/groundwork.json"])).toBe("plan");
  });

  it("finds nothing in an unrelated zip", () => {
    expect(findPlanRoot(["holiday/photo.jpg", "readme.txt"])).toBeNull();
  });

  it("doesn't look deeper than one folder", () => {
    expect(findPlanRoot(["a/b/groundwork.json"])).toBeNull();
  });

  it("won't guess between two plans", () => {
    expect(findPlanRoot(["a/groundwork.json", "b/groundwork.json"])).toBeNull();
  });
});
