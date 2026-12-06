import { log } from "@/lib/log";
import { openExternal } from "@/lib/tauri/opener";

/**
 * Opens a link inside saved rich text in the user's browser, as every other
 * link in the app does: the app's window ignores `target="_blank"` and
 * `window.open` (docs/audit-2026-11.md, A-14). Returns whether the click was
 * on a link, so the caller can stop the webview acting on it.
 */
export function openRichTextLink(target: EventTarget | null): boolean {
  const link = target instanceof Element ? target.closest("a[href]") : null;
  if (!link) return false;
  const href = link.getAttribute("href") ?? "";
  void openExternal(href).then((result) => {
    if (!result.ok) log.warn(`Couldn't open ${href}`, result.message);
  });
  return true;
}
