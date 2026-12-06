import { invoke } from "@tauri-apps/api/core";
import { ioError } from "@/lib/storage/errors";
import { err, ok, type StorageResult } from "@/lib/storage/StorageAdapter";

/**
 * TypeScript wrapper for the `set_plan_folder_scope` Rust command (see
 * CLAUDE.md, "Rust conventions" — feature code never calls `invoke()`
 * directly). Grants filesystem access to `newPath` until the app quits.
 *
 * The `fs` capability's own scope is empty (see ROADMAP.md, "tighten the
 * fs capability scope") — this runtime grant is what actually lets a
 * `FolderAdapter` rooted at `newPath` read or write anything. Call it
 * before constructing one, every time the app learns of a plan folder:
 * on startup for each remembered plan, or when the user picks a new one.
 */
export async function setPlanFolderScope(newPath: string): Promise<StorageResult<void>> {
  try {
    await invoke("set_plan_folder_scope", { newPath });
    return ok(undefined);
  } catch (cause) {
    return err(ioError(newPath, cause));
  }
}
