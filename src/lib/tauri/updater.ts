import { BundleType, getBundleType } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";

/**
 * TypeScript wrapper for the updater and process plugins (docs/updates.md;
 * see CLAUDE.md, "Rust conventions").
 */

export interface AvailableUpdate {
  version: string;
  /** Downloads, installs and restarts; `null` where the user installs it by hand (a `.deb`). */
  install: ((onProgress: (percent: number | null) => void) => Promise<UpdateResult<null>>) | null;
}

export type UpdateResult<T> = { ok: true; value: T } | { ok: false; message: string };

const TIMEOUT_MS = 30_000;

/**
 * Whether this build can check for updates: GitHub's release builds can, and
 * the browser stand-in pretends to. Builds made on a developer's computer
 * have no update key.
 */
export const CAN_CHECK_FOR_UPDATES =
  import.meta.env.VITE_GROUNDWORK_UPDATES === "1" || (import.meta.env.DEV && !isTauri());

function failure(cause: unknown): { ok: false; message: string } {
  return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
}

/**
 * Whether this copy was installed from a `.deb`, so a new version is
 * installed by hand from the download page. `false` if it can't tell.
 */
export async function installedFromDeb(): Promise<boolean> {
  try {
    return (await getBundleType()) === BundleType.Deb;
  } catch {
    return false;
  }
}

/** Asks GitHub for the newest version. Resolves to `null` if this is it. */
export async function checkForUpdate(): Promise<UpdateResult<AvailableUpdate | null>> {
  try {
    // A .deb belongs to the system's package manager, so Groundwork only says
    // there's a newer one. latest.json has no .deb, so it asks as an AppImage.
    const byHand = (await getBundleType()) === BundleType.Deb;
    const update = await check({ timeout: TIMEOUT_MS, ...(byHand && { target: "linux-x86_64-appimage" }) });
    if (!update) return { ok: true, value: null };
    if (byHand) await update.close();
    return {
      ok: true,
      value: { version: update.version, install: byHand ? null : (onProgress) => install(update, onProgress) },
    };
  } catch (cause) {
    return failure(cause);
  }
}

async function install(update: Update, onProgress: (percent: number | null) => void): Promise<UpdateResult<null>> {
  try {
    let total = 0;
    let done = 0;
    await update.downloadAndInstall((event) => {
      if (event.event === "Started") total = event.data.contentLength ?? 0;
      if (event.event === "Progress") done += event.data.chunkLength;
      onProgress(total > 0 ? Math.min(100, Math.round((done / total) * 100)) : null);
    });
    // Windows has already closed the app by now; its installer opens it again.
    await relaunch();
    return { ok: true, value: null };
  } catch (cause) {
    return failure(cause);
  }
}
