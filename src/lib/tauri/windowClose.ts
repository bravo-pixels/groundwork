import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { log } from "@/lib/log";

/**
 * TypeScript wrapper for closing the app's window (see CLAUDE.md, "Rust
 * conventions"). When the user closes the window and `shouldStop()` says so,
 * the close is held and `onStopped` runs instead; `closeWindow` then closes it
 * for real. Only in the desktop app — a browser tab has nothing to hold.
 * Returns a function that stops listening.
 */
export function onWindowCloseRequested(shouldStop: () => boolean, onStopped: () => void): () => void {
  if (!isTauri()) return () => {};
  let stopListening: (() => void) | null = null;
  let done = false;
  getCurrentWindow()
    .onCloseRequested((event) => {
      if (!shouldStop()) return;
      event.preventDefault();
      onStopped();
    })
    .then(
      (unlisten) => {
        if (done) unlisten();
        else stopListening = unlisten;
      },
      (cause: unknown) => log.error(`Couldn't watch for the window closing: ${cause instanceof Error ? cause.message : String(cause)}`),
    );
  return () => {
    done = true;
    stopListening?.();
  };
}

/** Closes the window without asking again. */
export async function closeWindow(): Promise<void> {
  if (!isTauri()) return;
  await getCurrentWindow().destroy();
}
