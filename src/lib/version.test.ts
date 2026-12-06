import { describe, expect, it } from "vitest";
import { isNewerVersion } from "./version";

describe("isNewerVersion", () => {
  it("compares major, then minor, then patch, as numbers", () => {
    expect(isNewerVersion("1.10.0", "1.9.9")).toBe(true);
    expect(isNewerVersion("2.0.0", "1.99.99")).toBe(true);
    expect(isNewerVersion("1.0.1", "1.0.0")).toBe(true);
    expect(isNewerVersion("1.0.0", "1.0.0")).toBe(false);
    expect(isNewerVersion("0.15.0", "1.0.0")).toBe(false);
  });

  it("never treats an unusual version as newer, or older", () => {
    expect(isNewerVersion("dev", "1.0.0")).toBe(false);
    expect(isNewerVersion("2.0.0", "unknown")).toBe(false);
  });
});
