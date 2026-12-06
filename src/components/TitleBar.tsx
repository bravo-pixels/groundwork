import { platform } from "@/lib/platform";

/**
 * The window's title bar. macOS's own title bar is set to "overlay" (see
 * src-tauri/tauri.conf.json) so the traffic lights float over our content
 * instead of reserving their own strip — we draw this ourselves instead,
 * shaded a step apart from the page (bg-muted, same "quiet surface" token
 * as cards) so it reads as its own band, per docs/design-notes.md.
 *
 * Height matches the standard macOS title bar (28px) rather than our usual
 * comfortable sizing.
 *
 * `data-tauri-drag-region` makes the bar draggable, restoring what overlay
 * mode gave up for free.
 */
const TITLE_BAR_HEIGHT_CLASS = "h-7"; // 28px

export function TitleBar() {
  // Windows and Linux keep their own title bar (docs/windows-and-linux.md, Decision 2).
  if (platform() !== "mac") return null;
  return (
    <div
      data-tauri-drag-region
      aria-hidden="true"
      className={`fixed inset-x-0 top-0 z-40 ${TITLE_BAR_HEIGHT_CLASS} border-b border-border bg-muted print:hidden`}
    />
  );
}
