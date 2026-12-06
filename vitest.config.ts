import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Separate from vite.config.ts: tests need none of the Tauri dev-server
// wiring (fixed port, HMR host, etc.), just the alias and JSX support.
export default defineConfig({
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify("1.0.0") },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
