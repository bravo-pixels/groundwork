/**
 * Which system Groundwork is running on, and the words that differ between
 * them (docs/windows-and-linux.md, Phase 2, items 1 and 4). Read from the
 * user agent: no plugin needed, and it works the same in the browser
 * stand-in. Built first for the Help page (docs/help.md); the rest of the
 * app's wording moves onto it with the Windows and Linux work.
 */

export type Platform = "mac" | "windows" | "linux";

/** The system from a user agent string; anything unrecognized counts as Linux. */
export function platformOf(userAgent: string): Platform {
  if (/Mac|iPhone|iPad/.test(userAgent)) return "mac";
  if (/Windows/.test(userAgent)) return "windows";
  return "linux";
}

export function platform(): Platform {
  return platformOf(typeof navigator === "undefined" ? "" : navigator.userAgent);
}

/** What the system's file browser is called: "Finder", "File Explorer", or "your file manager". */
export function fileManagerName(p: Platform = platform()): string {
  if (p === "mac") return "Finder";
  if (p === "windows") return "File Explorer";
  return "your file manager";
}

/** A keyboard shortcut as the system writes it: `shortcut("P")` is "⌘P" on a Mac, "Ctrl+P" elsewhere. */
export function shortcut(key: string, p: Platform = platform()): string {
  return p === "mac" ? `⌘${key}` : `Ctrl+${key}`;
}
