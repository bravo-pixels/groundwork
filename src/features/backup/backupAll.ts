import { findMissingPlans } from "@/features/plans/planFolders";
import { log } from "@/lib/log";
import { FolderAdapter } from "@/lib/storage/FolderAdapter";
import { pathInside, unusedName } from "@/lib/storage/planFolder";
import { planLabel, type PlanEntry } from "@/lib/storage/planList";
import { zipFolder } from "@/lib/tauri/zipFolder";
import { backupFileName } from "./backupNames";

export interface BackupAllResult {
  /** The file name of each backup saved. */
  saved: string[];
  notFound: string[];
  failed: { label: string; message: string }[];
}

/**
 * One zip per plan into `folder`, never overwriting one that's there
 * (docs/plans.md). A plan that can't be found or backed up is reported, and
 * the rest still go ahead.
 */
export async function backupAllPlans(
  plans: PlanEntry[],
  folder: string,
  onProgress: (done: number, total: number) => void,
): Promise<BackupAllResult> {
  const missing = await findMissingPlans(plans);
  const notFound = plans.filter((plan) => missing.includes(plan.path)).map(planLabel);
  const present = plans.filter((plan) => !missing.includes(plan.path));
  const destination = new FolderAdapter(folder);
  const taken = async (name: string) => {
    const exists = await destination.exists(name);
    return !exists.ok || exists.value;
  };

  const result: BackupAllResult = { saved: [], notFound, failed: [] };
  for (const [index, plan] of present.entries()) {
    onProgress(index + 1, present.length);
    const stem = backupFileName(plan.name).replace(/\.zip$/, "");
    const fileName = await unusedName(stem, taken, ".zip");
    const zipped = await zipFolder(plan.path, await pathInside(folder, fileName));
    if (zipped.ok) result.saved.push(fileName);
    else {
      // The label is the property's name, so the problem log gets the reason only.
      log.error(`Couldn't back up plan ${index + 1} of ${present.length}.`, zipped.message);
      result.failed.push({ label: planLabel(plan), message: zipped.message });
    }
  }
  return result;
}
