import { log, setLogContext, startLogFile } from "@/lib/log";
import { platform, type Platform } from "@/lib/platform";
import { appendToLog, HAS_LOG_FILE, homeFolder, installKind, prepareLogFile } from "@/lib/tauri/logFile";
import { APP_VERSION } from "@/lib/version";

/** Set up once, in `main.tsx` (docs/logging.md). */

const SYSTEM_NAMES: Record<Platform, string> = { mac: "macOS", windows: "Windows", linux: "Linux" };

/** The first line each time the app opens: which version, on which system, installed how. */
export function headerLine(version: string, system: Platform, kind: string | null, dev: boolean): string {
  const install = kind ? `, installed as ${kind}` : "";
  return `Groundwork ${version}${dev ? " (dev)" : ""} opened on ${SYSTEM_NAMES[system]}${install}.`;
}

/** Errors nothing else caught: recorded, so a blank window or a dead button leaves a trace. */
export function catchUncaughtErrors(): void {
  window.addEventListener("error", (event) => {
    log.error("Something went wrong that nothing caught.", event.error ?? event.message);
  });
  window.addEventListener("unhandledrejection", (event) => {
    log.error("Something went wrong that nothing caught.", event.reason);
  });
}

/** Starts the problem log, in the desktop app only. */
export async function startProblemLog(): Promise<void> {
  if (!HAS_LOG_FILE) return;
  setLogContext({ home: await homeFolder() });
  const header = headerLine(APP_VERSION, platform(), await installKind(), import.meta.env.DEV);
  await startLogFile({ prepare: prepareLogFile, append: appendToLog }, header);
}
