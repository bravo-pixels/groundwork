import { describe, expect, it } from "vitest";
import { fileManagerName, platformOf, shortcut } from "./platform";

describe("platformOf", () => {
  it("knows a Mac, Windows and Linux from their user agents", () => {
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15")).toBe("mac");
    expect(platformOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/120.0")).toBe("windows");
    expect(platformOf("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15")).toBe("linux");
  });

  it("counts an unknown or empty user agent as Linux", () => {
    expect(platformOf("")).toBe("linux");
  });
});

describe("wording", () => {
  it("names each system's file browser", () => {
    expect(fileManagerName("mac")).toBe("Finder");
    expect(fileManagerName("windows")).toBe("File Explorer");
    expect(fileManagerName("linux")).toBe("your file manager");
  });

  it("writes shortcuts the system's way", () => {
    expect(shortcut("P", "mac")).toBe("⌘P");
    expect(shortcut("P", "windows")).toBe("Ctrl+P");
  });
});
