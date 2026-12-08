import { getBundleType } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { appLogDir, homeDir, join } from "@tauri-apps/api/path";
import { exists, mkdir, readTextFile, remove, rename, writeTextFile } from "@tauri-apps/plugin-fs";

/**
 * TypeScript wrapper for the problem log's file (docs/logging.md; see
 * CLAUDE.md, "Rust conventions"). The file lives in the system's own log
 * folder, which `lib.rs` allows, never in the plan folder, so the storage
 * adapter isn't involved: this is the app's file, not the plan's.
 *
 * Nothing here throws or logs: a log that can't be written must not cause
 * more errors. Failures come back as `false` or `null`.
 */

export const LOG_NAME = "groundwork.log";
export const OLD_LOG_NAME = "groundwork.old.log";

/** Past this size at start-up, the file becomes the old one and a new one starts (Decision 5). */
export const LOG_LIMIT = 256 * 1024;

/** Whether there's a log file at all: only in the desktop app, not the browser preview. */
export const HAS_LOG_FILE = isTauri();

async function paths(): Promise<{ folder: string; current: string; old: string }> {
  const folder = await appLogDir();
  return { folder, current: await join(folder, LOG_NAME), old: await join(folder, OLD_LOG_NAME) };
}

/** The log's full path, for *Show in Finder*. */
export async function logFilePath(): Promise<string | null> {
  try {
    return (await paths()).current;
  } catch {
    return null;
  }
}

/** The home folder, so the log can leave it out. */
export async function homeFolder(): Promise<string | null> {
  try {
    return await homeDir();
  } catch {
    return null;
  }
}

/** How the app was installed: "dmg", "nsis" (the Windows installer), "appimage", "deb", or `null` if it can't tell. */
export async function installKind(): Promise<string | null> {
  try {
    return String(await getBundleType()).toLowerCase();
  } catch {
    return null;
  }
}

/** Makes the log folder, and starts a new file if the last one has grown past the limit. */
export async function prepareLogFile(): Promise<boolean> {
  try {
    const { folder, current, old } = await paths();
    await mkdir(folder, { recursive: true });
    if (await exists(current)) {
      const text = await readTextFile(current);
      if (new Blob([text]).size > LOG_LIMIT) {
        if (await exists(old)) await remove(old);
        await rename(current, old);
      }
    }
    return true;
  } catch {
    return false;
  }
}

/** Adds lines to the end of the log. */
export async function appendToLog(text: string): Promise<boolean> {
  try {
    await writeTextFile((await paths()).current, text, { append: true, create: true });
    return true;
  } catch {
    return false;
  }
}

/** The whole log, the older file first, for *Copy the log*. `null` if it can't be read. */
export async function readLog(): Promise<string | null> {
  try {
    const { current, old } = await paths();
    const parts: string[] = [];
    if (await exists(old)) parts.push(await readTextFile(old));
    if (await exists(current)) parts.push(await readTextFile(current));
    return parts.join("");
  } catch {
    return null;
  }
}
