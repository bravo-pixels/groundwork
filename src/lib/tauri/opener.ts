import { join } from "@tauri-apps/api/path";
import { openPath, openUrl, revealItemInDir } from "@tauri-apps/plugin-opener";

export type OpenResult = { ok: true } | { ok: false; message: string };

/**
 * TypeScript wrapper for the opener plugin's `open_url` (see CLAUDE.md,
 * "Rust conventions" — feature code never calls Tauri directly). Opens a web
 * link in the user's default browser: the app's window ignores ordinary
 * `target="_blank"` links. The `opener` capability allows http, https,
 * mailto and tel links only.
 */
export async function openExternal(url: string): Promise<OpenResult> {
  try {
    await openUrl(url);
    return { ok: true };
  } catch (cause) {
    return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
  }
}

/**
 * Opens a file in the app the system uses for it (Preview, Word, Numbers…).
 * The `opener` capability allows only files inside an `attachments` folder
 * (docs/margin-objects.md, Decision A2) and calendar files (`.ics`), which
 * open in the system's calendar app (docs/calendar.md).
 */
export async function openFile(path: string): Promise<OpenResult> {
  try {
    await openPath(path);
    return { ok: true };
  } catch (cause) {
    return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
  }
}

/** A file in the plan folder as a full path, with the system's own separators. `path` is `/`-separated. */
export function joinPath(folder: string, path: string): Promise<string> {
  return join(folder, ...path.split("/"));
}

/** Shows a file selected in Finder, File Explorer or the Linux file manager. */
export async function revealFile(path: string): Promise<OpenResult> {
  try {
    await revealItemInDir(path);
    return { ok: true };
  } catch (cause) {
    return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
  }
}
