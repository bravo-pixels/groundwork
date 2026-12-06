import { z } from "zod";
import { appConfigDir, join } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import { FolderAdapter } from "./FolderAdapter";
import { err, ok, type StorageResult } from "./StorageAdapter";
import { ioError } from "./errors";
import { PlanEntrySchema, type PlanEntry } from "./planList";

/**
 * Where we remember which plan folder the user picked, so first-launch
 * onboarding only has to happen once. This lives in the app's own config
 * directory (e.g. `~/Library/Application Support/org.groundwork.desktop` on
 * macOS) — it is bootstrap information about the app installation, separate
 * from `groundwork.json`, which lives *inside* the plan folder itself and
 * indexes the user's actual plan data.
 */
const APP_SETTINGS_FILE = "app-settings.json";

const AppSettingsSchema = z.object({
  planFolderPath: z.string().nullable(),
  /** Every plan this computer knows about (docs/plans.md). Files from before v0.10.0 don't have it. */
  plans: z.array(PlanEntrySchema).default([]),
});
type AppSettings = z.infer<typeof AppSettingsSchema>;

async function configAdapter(): Promise<FolderAdapter> {
  return new FolderAdapter(await appConfigDir());
}

/**
 * Opens the native folder picker so the user can choose (or change) their
 * plan folder. Resolves to `null` — not an error — if the user cancels.
 */
export async function chooseFolder(title = "Choose your plan folder"): Promise<StorageResult<string | null>> {
  try {
    const selected = await open({
      directory: true,
      multiple: false,
      title,
    });
    if (selected === null) return ok(null);
    return ok(Array.isArray(selected) ? (selected[0] ?? null) : selected);
  } catch (cause) {
    return err(ioError("<folder picker>", cause));
  }
}

async function readAppSettings(): Promise<StorageResult<AppSettings>> {
  const result = await (await configAdapter()).readJson(APP_SETTINGS_FILE, AppSettingsSchema);
  // No settings file yet means no folder has been picked — that is not a failure.
  if (!result.ok && result.error.code === "not-found") return ok({ planFolderPath: null, plans: [] });
  return result;
}

/** Changes part of the settings, leaving the rest as it was. */
async function updateAppSettings(change: Partial<AppSettings>): Promise<StorageResult<void>> {
  const current = await readAppSettings();
  if (!current.ok) return current;
  return (await configAdapter()).writeJson(APP_SETTINGS_FILE, AppSettingsSchema, { ...current.value, ...change });
}

/** The remembered plan folder path from a previous launch, or `null` if none has been set yet. */
export async function getRememberedPlanFolder(): Promise<StorageResult<string | null>> {
  const result = await readAppSettings();
  return result.ok ? ok(result.value.planFolderPath) : result;
}

/** Persists `path` as the plan folder to reopen on the next launch. */
export async function rememberPlanFolder(path: string): Promise<StorageResult<void>> {
  return updateAppSettings({ planFolderPath: path });
}

/** Clears the remembered plan folder (e.g. so onboarding runs again). */
export async function forgetPlanFolder(): Promise<StorageResult<void>> {
  return updateAppSettings({ planFolderPath: null });
}

/** The list of plans on this computer. */
export async function getRememberedPlans(): Promise<StorageResult<PlanEntry[]>> {
  const result = await readAppSettings();
  return result.ok ? ok(result.value.plans) : result;
}

export async function rememberPlans(plans: PlanEntry[]): Promise<StorageResult<void>> {
  return updateAppSettings({ plans });
}

/** The full path of `name` inside `folder`. */
export async function pathInside(folder: string, name: string): Promise<string> {
  return join(folder, name);
}

/** `name`, or `name 2`, `name 3`… : the first that `taken` says is free. */
export async function unusedName(
  name: string,
  taken: (candidate: string) => Promise<boolean>,
  extension = "",
): Promise<string> {
  for (let attempt = 1; attempt < 1000; attempt++) {
    const candidate = `${name}${attempt === 1 ? "" : ` ${attempt}`}${extension}`;
    if (!(await taken(candidate))) return candidate;
  }
  throw new Error(`No unused name for "${name}".`);
}

/** Makes a new, empty folder inside `parent`, never reusing one. Resolves to its full path. */
export async function createPlanFolder(parent: string, name: string): Promise<StorageResult<string>> {
  try {
    const adapter = new FolderAdapter(parent);
    const folderName = await unusedName(name, async (candidate) => {
      const exists = await adapter.exists(candidate);
      if (!exists.ok) throw new Error(exists.error.message);
      return exists.value;
    });
    const made = await adapter.ensureDir(folderName);
    if (!made.ok) return made;
    return ok(await pathInside(parent, folderName));
  } catch (cause) {
    return err(ioError(parent, cause));
  }
}
