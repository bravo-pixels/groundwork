/// <reference types="vite/client" />

/** The app's version from package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Set by `npm run app:dev`, which runs the desktop app under its own development id. */
  readonly VITE_GROUNDWORK_DEV_APP?: string;
  /** Set by .github/workflows/release.yml: this build carries the updater (docs/updates.md). */
  readonly VITE_GROUNDWORK_UPDATES?: string;
}
