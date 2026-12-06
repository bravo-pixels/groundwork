import { plainWords } from "@/lib/plainWords";

const PLAN_INDEX = "groundwork.json";

/** Today as `2026-11-10`, in local time. */
export function isoDay(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** What the save dialog suggests: `Groundwork backup 2026-11-10 Oak Hollow.zip`. */
export function backupFileName(propertyName: string, now = new Date()): string {
  const parts = ["Groundwork backup", isoDay(now), plainWords(propertyName).slice(0, 60).trim()];
  return `${parts.filter(Boolean).join(" ")}.zip`;
}

/** The new folder a backup unpacks into, named after its zip. */
export function restoredFolderName(zipPath: string): string {
  const file = zipPath.split(/[/\\]/).pop() ?? "";
  return plainWords(file.replace(/\.zip$/i, "")) || "Restored plan";
}

/**
 * Where the plan is in a zip's list of names: `""` when `groundwork.json` is
 * at the top, its folder's name when it's inside one top folder (Groundwork's
 * backups, the release script's, Finder's Compress), or `null` if there's no
 * plan or it can't tell which one is meant.
 */
export function findPlanRoot(names: string[]): string | null {
  const plain = names.filter((name) => !name.startsWith("__MACOSX/"));
  if (plain.includes(PLAN_INDEX)) return "";
  const folders = plain.flatMap((name) => {
    const parts = name.split("/");
    return parts.length === 2 && parts[1] === PLAN_INDEX && parts[0] ? [parts[0]] : [];
  });
  return folders.length === 1 ? (folders[0] ?? null) : null;
}
