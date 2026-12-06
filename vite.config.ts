import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// @ts-expect-error type error without @types/node package
import process from "node:process";

const host = process.env.TAURI_DEV_HOST;

// https://vite.dev/config/
export default defineConfig(() => ({
  plugins: [react(), tailwindcss()],

  // The app's version, shown in the sidebar. npm sets this for any `npm run`
  // script — including the dev server and build Tauri starts — and the
  // installed app's version comes from the same package.json (tauri.conf.json).
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version ?? "unknown"),
  },

  // The app loads from disk, so one large main chunk costs nothing noticeable
  // (docs/audit-2026-11.md, N-4); pdf.js is split off and loaded only when needed.
  // `license` lists the npm packages bundled into the app, with their license
  // texts; scripts/licenses.mjs adds the Rust crates for the licenses page.
  build: {
    chunkSizeWarningLimit: 2000,
    license: { fileName: "licenses-npm.json" },
  },

  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
