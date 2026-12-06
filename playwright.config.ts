import { defineConfig, devices } from "@playwright/test";

// Smoke tests run the app in a plain browser against the Vite dev server,
// where `src/lib/tauri/browserShim.ts` stands in for the Tauri runtime —
// Tauri's macOS webview has no WebDriver, so the real desktop shell can't
// be driven. These cover the UI and its flows; the storage layer's own unit
// tests cover real file I/O semantics.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:1435",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // A fresh server of their own, on a port nothing else uses: a dev server
  // left running on 1420 can hold stale pre-bundled modules and fail tests
  // that would pass (docs/audit-2026-11.md, A-21).
  webServer: {
    command: "npm run dev -- --port 1435 --strictPort",
    url: "http://localhost:1435",
    reuseExistingServer: false,
  },
});
