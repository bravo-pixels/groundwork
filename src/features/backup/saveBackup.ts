import { log } from "@/lib/log";
import { chooseBackupDestination, zipFolder } from "@/lib/tauri/zipFolder";
import { backupFileName } from "./backupNames";

export type SaveBackupResult =
  | { kind: "saved"; path: string; files: number }
  | { kind: "cancelled" }
  | { kind: "error"; message: string };

/**
 * *Save a backup…*: asks where, then zips the plan folder there and checks it
 * (docs/backup.md). `onBusy` gets the message to show while it runs, then null.
 */
export async function saveBackup(
  planFolder: string,
  propertyName: string,
  onBusy: (message: string | null) => void,
): Promise<SaveBackupResult> {
  const dest = await chooseBackupDestination(backupFileName(propertyName));
  if (!dest.ok) {
    log.error("Couldn't ask where to save a backup.", dest.message);
    return { kind: "error", message: dest.message };
  }
  if (dest.value === null) return { kind: "cancelled" };

  onBusy("Saving your backup…");
  const zipped = await zipFolder(planFolder, dest.value);
  onBusy(null);
  if (!zipped.ok) {
    log.error("Couldn't save a backup.", zipped.message);
    return { kind: "error", message: zipped.message };
  }
  return { kind: "saved", path: dest.value, files: zipped.value };
}
