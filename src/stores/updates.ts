import { create } from "zustand";
import { log } from "@/lib/log";
import { CAN_CHECK_FOR_UPDATES, checkForUpdate, type AvailableUpdate } from "@/lib/tauri/updater";

/**
 * The "updates" domain store (docs/updates.md): whether there's a newer
 * Groundwork. Whether to look when the app opens is a choice of this
 * computer, kept in local storage like the theme.
 */

const CHECK_KEY = "groundwork:check-for-updates";

type UpdateStatus = "idle" | "checking" | "current" | "available" | "installing" | "error";

/** On unless it was turned off. */
export function readChecksOnOpen(stored: string | null): boolean {
  return stored !== "off";
}

function readStored(): string | null {
  try {
    return localStorage.getItem(CHECK_KEY);
  } catch {
    return null;
  }
}

interface UpdatesState {
  checksOnOpen: boolean;
  status: UpdateStatus;
  update: AvailableUpdate | null;
  /** How much of the download is done; `null` if it isn't known. */
  percent: number | null;
  error: string | null;
  setChecksOnOpen: (on: boolean) => void;
  /** Call once on app start. Says nothing if it can't reach GitHub: being offline isn't a problem. */
  checkOnOpen: () => Promise<void>;
  check: () => Promise<void>;
  install: () => Promise<void>;
}

export const useUpdatesStore = create<UpdatesState>((set, get) => ({
  checksOnOpen: readChecksOnOpen(readStored()),
  status: "idle",
  update: null,
  percent: null,
  error: null,

  setChecksOnOpen(on) {
    set({ checksOnOpen: on });
    try {
      localStorage.setItem(CHECK_KEY, on ? "on" : "off");
    } catch {
      // Not remembered, but it holds until the app closes.
    }
  },

  async checkOnOpen() {
    if (!CAN_CHECK_FOR_UPDATES || !get().checksOnOpen || get().status !== "idle") return;
    await get().check();
    if (get().status === "error") set({ status: "idle", error: null });
  },

  async check() {
    if (get().status === "checking" || get().status === "installing") return;
    set({ status: "checking", error: null });
    const result = await checkForUpdate();
    if (!result.ok) {
      log.warn("Couldn't check for a new version.", result.message);
      set({ status: "error", update: null, error: result.message });
    }
    else set({ status: result.value ? "available" : "current", update: result.value });
  },

  async install() {
    const install = get().update?.install;
    if (!install || get().status === "installing") return;
    set({ status: "installing", percent: null, error: null });
    const result = await install((percent) => set({ percent }));
    // The app restarts when it works; still here means it didn't.
    if (!result.ok) {
      log.error("Couldn't install the new version.", result.message);
      set({ status: "available", error: result.message });
    }
  },
}));
