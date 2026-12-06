import { create } from "zustand";
import type { StorageError } from "@/lib/storage/StorageAdapter";
import {
  chooseFolder,
  getRememberedPlanFolder,
  getRememberedPlans,
  rememberPlanFolder,
  rememberPlans,
} from "@/lib/storage/planFolder";
import { addPlan, ensurePlan, relocatePlan, removePlan, renamePlan, type PlanEntry } from "@/lib/storage/planList";
import { setPlanFolderScope } from "@/lib/tauri/fsScope";
import { usePlanStore } from "./plan";

/**
 * The "settings" domain store (see CLAUDE.md, "State: Zustand — single store
 * per domain") — app-level bootstrap state, distinct from the plan's own
 * content: which plan folder is open and the list of plans on this computer
 * (docs/plans.md). This is where a settings page's other preferences would
 * live later.
 *
 * This also grants filesystem scope to the plan folders (see
 * `setPlanFolderScope`) — `planFolderPath` never changes here
 * without it, so nothing downstream has to think about scope at all.
 */

type SettingsStatus = "loading" | "ready";

interface SettingsState {
  status: SettingsStatus;
  planFolderPath: string | null;
  /** The plan open before this one, for leaving a new plan without finishing it. */
  previousPlanFolderPath: string | null;
  plans: PlanEntry[];
  error: StorageError | null;
}

type ListResult = { ok: true } | { ok: false; message: string };

interface SettingsActions {
  /** Reads the plan folder remembered from a previous launch, if any. Call once on app start. */
  loadRememberedPlanFolder: () => Promise<void>;
  /**
   * Opens the native folder picker and, if the user picks a folder,
   * remembers it and updates `planFolderPath`. Resolves `true` once a
   * folder is set; `false` if the user cancelled or something went wrong
   * (see `error` for which).
   */
  chooseAndRememberPlanFolder: () => Promise<boolean>;
  /**
   * Opens `path` as the plan folder from now on (a restored backup; see
   * docs/plans.md). The open plan is cleared first, so nothing renders the
   * old plan against the new folder.
   */
  switchPlanFolder: (path: string) => Promise<ListResult>;
  /** Adds a plan to the list, or updates the one at that path. */
  addToPlans: (entry: PlanEntry) => Promise<ListResult>;
  /** Takes a plan off the list. Its folder is left alone. */
  removeFromPlans: (path: string) => Promise<ListResult>;
  /** Points a plan at the folder it was moved to. */
  relocateInPlans: (from: string, to: string) => Promise<ListResult>;
}

export const useSettingsStore = create<SettingsState & SettingsActions>((set, get) => ({
  status: "loading",
  planFolderPath: null,
  previousPlanFolderPath: null,
  plans: [],
  error: null,

  async loadRememberedPlanFolder() {
    const result = await getRememberedPlanFolder();
    if (!result.ok) {
      set({ status: "ready", planFolderPath: null, error: result.error });
      return;
    }

    const remembered = await getRememberedPlans();
    const plans = remembered.ok ? remembered.value : [];
    // Every listed plan can be switched to, and checked for being where it was.
    for (const plan of plans) await setPlanFolderScope(plan.path);

    if (result.value === null) {
      set({ status: "ready", planFolderPath: null, plans, error: null });
      return;
    }

    const scoped = await setPlanFolderScope(result.value);
    if (!scoped.ok) {
      set({ status: "ready", planFolderPath: null, error: scoped.error });
      return;
    }

    set({ status: "ready", planFolderPath: result.value, plans: ensurePlan(plans, result.value), error: null });
  },

  async chooseAndRememberPlanFolder() {
    const chosen = await chooseFolder();
    if (!chosen.ok) {
      set({ error: chosen.error });
      return false;
    }
    if (chosen.value === null) {
      return false; // the user cancelled — not an error
    }

    const scoped = await setPlanFolderScope(chosen.value);
    if (!scoped.ok) {
      set({ error: scoped.error });
      return false;
    }

    const remembered = await rememberPlanFolder(chosen.value);
    if (!remembered.ok) {
      set({ error: remembered.error });
      return false;
    }

    set({ planFolderPath: chosen.value, plans: ensurePlan(get().plans, chosen.value), error: null });
    return true;
  },

  async switchPlanFolder(path) {
    const scoped = await setPlanFolderScope(path);
    if (!scoped.ok) return { ok: false, message: scoped.error.message };

    const remembered = await rememberPlanFolder(path);
    if (!remembered.ok) return { ok: false, message: remembered.error.message };

    usePlanStore.getState().reset();
    set({
      planFolderPath: path,
      previousPlanFolderPath: get().planFolderPath,
      plans: ensurePlan(get().plans, path),
      error: null,
    });
    return { ok: true };
  },

  addToPlans: (entry) => saveList(addPlan(get().plans, entry)),
  removeFromPlans: (path) => saveList(removePlan(get().plans, path)),
  relocateInPlans: (from, to) => saveList(relocatePlan(get().plans, from, to)),
}));

async function saveList(plans: PlanEntry[]): Promise<ListResult> {
  const saved = await rememberPlans(plans);
  if (!saved.ok) return { ok: false, message: saved.error.message };
  useSettingsStore.setState({ plans });
  return { ok: true };
}

// Keeps the list's copy of the open plan's name current, however it changed.
usePlanStore.subscribe((plan) => {
  if (plan.status !== "ready" || !plan.property) return;
  const { planFolderPath, plans } = useSettingsStore.getState();
  if (!planFolderPath) return;
  if (plans.find((entry) => entry.path === planFolderPath)?.name === plan.property.name) return;
  void saveList(renamePlan(plans, planFolderPath, plan.property.name));
});
