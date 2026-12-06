export type PrintResult = { ok: true } | { ok: false; message: string };

/**
 * Opens the system print dialog for the window's page — where "Save as PDF"
 * also lives, so this is the PDF export too (docs/printing.md). In the
 * desktop app Tauri replaces `window.print` with its webview print command
 * (allowed by `core:webview:allow-print` in the capability), which resolves
 * once the dialog is open; in a browser it's the browser's own print.
 */
export async function printWindow(): Promise<PrintResult> {
  try {
    await Promise.resolve(window.print() as unknown);
    return { ok: true };
  } catch (cause) {
    return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
  }
}
