import { beforeEach, describe, expect, it } from "vitest";
import { readTextSize, readThemePreference, resolveTheme, useUiStore } from "./ui";

describe("readThemePreference", () => {
  it("carries over a stored light or dark", () => {
    expect(readThemePreference("dark")).toBe("dark");
    expect(readThemePreference("light")).toBe("light");
  });

  it("follows this computer when nothing is stored, or it's garbled", () => {
    expect(readThemePreference(null)).toBe("system");
    expect(readThemePreference("system")).toBe("system");
    expect(readThemePreference("not-a-theme")).toBe("system");
  });
});

describe("resolveTheme", () => {
  it("uses an explicit choice, regardless of the system", () => {
    expect(resolveTheme("dark", false)).toBe("dark");
    expect(resolveTheme("light", true)).toBe("light");
  });

  it("follows the system when asked to", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
});

describe("readTextSize", () => {
  it("reads a stored size", () => {
    expect(readTextSize("large")).toBe("large");
    expect(readTextSize("larger")).toBe("larger");
  });

  it("is standard otherwise", () => {
    expect(readTextSize(null)).toBe("standard");
    expect(readTextSize("huge")).toBe("standard");
  });
});

describe("useUiStore", () => {
  beforeEach(() => {
    // Reset to a known state — the store is a module-level singleton.
    useUiStore.getState().setThemePreference("light");
    useUiStore.getState().setTextSize("standard");
  });

  it("starts importable and usable outside a browser (no window/document/localStorage)", () => {
    // If the module's side effects weren't guarded, importing it (done at
    // the top of this file) or calling a setter under Vitest's "node"
    // environment would already have thrown before we got here.
    expect(["light", "dark"]).toContain(useUiStore.getState().theme);
  });

  it("setThemePreference updates the choice and what's showing", () => {
    useUiStore.getState().setThemePreference("dark");
    expect(useUiStore.getState()).toMatchObject({ themePreference: "dark", theme: "dark" });
  });

  it("can go back to following this computer", () => {
    useUiStore.getState().setThemePreference("dark");
    useUiStore.getState().setThemePreference("system");
    expect(useUiStore.getState().themePreference).toBe("system");
  });

  it("setTextSize updates the size", () => {
    useUiStore.getState().setTextSize("larger");
    expect(useUiStore.getState().textSize).toBe("larger");
  });
});
