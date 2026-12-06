import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";

/**
 * TypeScript wrappers for the backup commands in
 * `src-tauri/src/commands/backup.rs` and the dialogs that go with them
 * (docs/backup.md). The dialogs also grant the app access to what's chosen,
 * which those commands check. Rust's error strings are written to be shown
 * to the user, so `message` can be displayed as it is.
 */
export type ZipResult<T> = { ok: true; value: T } | { ok: false; message: string };

function failure(cause: unknown): { ok: false; message: string } {
  return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
}

/** The system's save dialog. Resolves to `null` if the user cancels. */
export async function chooseBackupDestination(suggestedName: string): Promise<ZipResult<string | null>> {
  try {
    const value = await save({
      title: "Save a backup",
      defaultPath: suggestedName,
      filters: [{ name: "Zip file", extensions: ["zip"] }],
    });
    return { ok: true, value };
  } catch (cause) {
    return failure(cause);
  }
}

/** Picks a backup to restore. Resolves to `null` if the user cancels. */
export async function chooseBackupFile(): Promise<ZipResult<string | null>> {
  try {
    const value = await open({
      title: "Choose a backup to restore",
      multiple: false,
      directory: false,
      filters: [{ name: "Zip file", extensions: ["zip"] }],
    });
    return { ok: true, value };
  } catch (cause) {
    return failure(cause);
  }
}

/** Zips `source` to `dest` and checks the result. Resolves to how many files went in. */
export async function zipFolder(source: string, dest: string): Promise<ZipResult<number>> {
  try {
    return { ok: true, value: await invoke<number>("zip_folder", { source, dest }) };
  } catch (cause) {
    return failure(cause);
  }
}

/** Every name inside the zip. */
export async function listZip(zip: string): Promise<ZipResult<string[]>> {
  try {
    return { ok: true, value: await invoke<string[]>("list_zip", { zip }) };
  } catch (cause) {
    return failure(cause);
  }
}

export interface UnzipRequest {
  zip: string;
  /** The folder to make the new folder in. */
  parent: string;
  /** The new folder's name; a number is added if it's taken. */
  name: string;
  /** The part of the zip to unpack: `""`, or the top folder holding the plan. */
  prefix: string;
  /** Refuses a `parent` inside this folder. */
  avoid: string | null;
}

/** Unpacks into a new folder. Resolves to that folder and how many files went in. */
export async function unzipToFolder(request: UnzipRequest): Promise<ZipResult<{ folder: string; files: number }>> {
  try {
    const [folder, files] = await invoke<[string, number]>("unzip_to_folder", { ...request });
    return { ok: true, value: { folder, files } };
  } catch (cause) {
    return failure(cause);
  }
}
