import { create } from "zustand";
import { parseNavOrder, USUAL_ORDER, type NavOrder } from "@/lib/navigation";

/**
 * The "ui" domain store (see CLAUDE.md, "State: Zustand — single store per
 * domain") — presentation state that isn't plan data or app-bootstrap
 * settings: the theme, text size and menu order (docs/settings.md,
 * docs/sidebar.md *Your own order*). All are conveniences
 * of this computer, so they live in local storage rather than a plan.
 */

export type Theme = "light" | "dark";
export type ThemePreference = "system" | Theme;
export type TextSize = "standard" | "large" | "larger";

const THEME_KEY = "groundwork:theme";
const TEXT_SIZE_KEY = "groundwork:text-size";
const NAV_ORDER_KEY = "groundwork:nav-order";
const SHOW_PROGRESS_KEY = "groundwork:show-progress";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** A stored choice carries over; anything else means following this computer. */
export function readThemePreference(stored: string | null): ThemePreference {
  return stored === "light" || stored === "dark" ? stored : "system";
}

/** Pure precedence rule: an explicit choice wins, otherwise follow the system. */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): Theme {
  if (preference !== "system") return preference;
  return systemPrefersDark ? "dark" : "light";
}

export function readTextSize(stored: string | null): TextSize {
  return stored === "large" || stored === "larger" ? stored : "standard";
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // localStorage can throw (private browsing, disabled storage, ...)
  }
}

function persist(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Best effort — the choice still works for this session even if it can't persist.
  }
}

function forget(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Best effort, as with persist.
  }
}

function darkQuery(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(DARK_QUERY) : null;
}

/**
 * Reflects `theme` onto <html> as the `.dark` class that globals.css's
 * `@custom-variant dark` keys off. Guarded so this module is safe to import
 * outside a browser (e.g. Vitest's default "node" environment) — it just
 * becomes a no-op there.
 */
function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
}

/** globals.css scales the page from this, on screen only, so printing isn't affected. */
function applyTextSize(size: TextSize): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.textSize = size;
}

interface UiState {
  /** What's showing now. */
  theme: Theme;
  /** What was chosen. */
  themePreference: ThemePreference;
  textSize: TextSize;
  /** The sidebar's groups and pages in the order chosen in Settings. */
  navOrder: NavOrder;
  /** Whether sections show how far along they are (docs/overview.md, *Turning them off*). */
  showProgress: boolean;
  /** Forms on screen with changes not yet saved, by an id each form picks (see `useUnsavedChanges`). */
  unsavedForms: string[];
  /** Asking whether to quit with unsaved changes (the window's close button or ⌘Q). */
  asksToQuit: boolean;
  setThemePreference: (preference: ThemePreference) => void;
  setTextSize: (size: TextSize) => void;
  setNavOrder: (order: NavOrder) => void;
  /** Back to the usual order, forgetting the saved one. */
  resetNavOrder: () => void;
  setShowProgress: (show: boolean) => void;
  setUnsaved: (formId: string, unsaved: boolean) => void;
  setAsksToQuit: (asks: boolean) => void;
}

export const useUiStore = create<UiState>((set, get) => {
  const themePreference = readThemePreference(readStored(THEME_KEY));
  const theme = resolveTheme(themePreference, darkQuery()?.matches ?? false);
  const textSize = readTextSize(readStored(TEXT_SIZE_KEY));
  // Applied here, at store-creation time — which happens as this module is
  // imported, before React's first render — rather than in a useEffect, so
  // the very first paint is already right instead of flashing the wrong one.
  applyTheme(theme);
  applyTextSize(textSize);

  // Following this computer means changing when it does.
  darkQuery()?.addEventListener("change", (event) => {
    if (get().themePreference !== "system") return;
    const next = resolveTheme("system", event.matches);
    applyTheme(next);
    set({ theme: next });
  });

  return {
    theme,
    themePreference,
    textSize,
    navOrder: parseNavOrder(readStored(NAV_ORDER_KEY)),
    // On unless turned off.
    showProgress: readStored(SHOW_PROGRESS_KEY) !== "off",
    unsavedForms: [],
    asksToQuit: false,

    setAsksToQuit(asks) {
      set({ asksToQuit: asks });
    },

    setUnsaved(formId, unsaved) {
      const others = get().unsavedForms.filter((id) => id !== formId);
      set({ unsavedForms: unsaved ? [...others, formId] : others });
    },

    setThemePreference(preference) {
      const next = resolveTheme(preference, darkQuery()?.matches ?? false);
      applyTheme(next);
      persist(THEME_KEY, preference);
      set({ theme: next, themePreference: preference });
    },

    setTextSize(size) {
      applyTextSize(size);
      persist(TEXT_SIZE_KEY, size);
      set({ textSize: size });
    },

    setNavOrder(order) {
      persist(NAV_ORDER_KEY, JSON.stringify(order));
      set({ navOrder: order });
    },

    setShowProgress(show) {
      persist(SHOW_PROGRESS_KEY, show ? "on" : "off");
      set({ showProgress: show });
    },

    resetNavOrder() {
      forget(NAV_ORDER_KEY);
      set({ navOrder: USUAL_ORDER });
    },
  };
});
