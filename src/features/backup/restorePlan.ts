import type { Outcome } from "@/lib/outcome";
import { FolderAdapter } from "@/lib/storage/FolderAdapter";
import { chooseFolder } from "@/lib/storage/planFolder";
import { setPlanFolderScope } from "@/lib/tauri/fsScope";
import { chooseBackupFile, listZip, unzipToFolder } from "@/lib/tauri/zipFolder";
import { checkPlanFolder } from "@/stores/plan";
import { findPlanRoot, restoredFolderName } from "./backupNames";

export interface RestoreChoice {
  zip: string;
  prefix: string;
  parent: string;
}

export interface UnpackedPlan {
  folder: string;
  files: number;
  propertyNames: string[];
}

/** Asks which backup and where to put it, stopping early if the zip holds no plan. */
export async function chooseRestore(): Promise<Outcome<RestoreChoice>> {
  const zip = await chooseBackupFile();
  if (!zip.ok) return { status: "failed", message: zip.message };
  if (zip.value === null) return { status: "cancelled" };

  const names = await listZip(zip.value);
  if (!names.ok) return { status: "failed", message: names.message };
  const prefix = findPlanRoot(names.value);
  if (prefix === null) return { status: "failed", message: "This zip doesn't contain a Groundwork plan." };

  const parent = await chooseFolder("Choose where to put the restored plan");
  if (!parent.ok) return { status: "failed", message: parent.error.message };
  if (parent.value === null) return { status: "cancelled" };

  return { status: "ok", value: { zip: zip.value, prefix, parent: parent.value } };
}

/**
 * Unpacks into a new folder and checks the plan there opens. Nothing switches
 * here. If the check fails the folder is left in place to look at.
 */
export async function unpackAndCheck(choice: RestoreChoice, currentFolder: string | null): Promise<Outcome<UnpackedPlan>> {
  const unpacked = await unzipToFolder({
    zip: choice.zip,
    parent: choice.parent,
    name: restoredFolderName(choice.zip),
    prefix: choice.prefix,
    avoid: currentFolder,
  });
  if (!unpacked.ok) return { status: "failed", message: unpacked.message };
  const { folder, files } = unpacked.value;

  const scoped = await setPlanFolderScope(folder);
  if (!scoped.ok) return { status: "failed", message: scoped.error.message };

  const checked = await checkPlanFolder(new FolderAdapter(folder));
  if (!checked.ok) {
    return {
      status: "failed",
      message: `This backup can't be opened, so nothing was switched. ${checked.error.message} The unpacked copy is in ${folder}.`,
    };
  }
  return { status: "ok", value: { folder, files, propertyNames: checked.value.propertyNames } };
}
