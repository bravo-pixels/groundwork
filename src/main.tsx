import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./styles/globals.css";
import { setLogContext } from "./lib/log";
import { catchUncaughtErrors, startProblemLog } from "./lib/startLogging";
import { useSettingsStore } from "./stores/settings";

async function start() {
  // Before the stand-in below adds its own copy of the Tauri bridge.
  const inDesktopShell = "__TAURI_INTERNALS__" in window;

  // In `npm run dev` opened in a plain browser (Playwright, a browser pane)
  // there's no Tauri runtime — stand one in. The `DEV` check lets Vite drop
  // this branch, and the shim with it, from production builds.
  if (import.meta.env.DEV && !inDesktopShell) {
    const { installBrowserShim } = await import("./lib/tauri/browserShim");
    await installBrowserShim();
  }

  // A development build in the desktop shell must run under its own app id
  // (`npm run app:dev`), never the installed app's — that one remembers the
  // real plan folder (docs/releasing.md).
  const wrongDesktopId =
    import.meta.env.DEV && inDesktopShell && !import.meta.env.VITE_GROUNDWORK_DEV_APP;

  // The problem log (docs/logging.md): leaves the plan folders out of every
  // line, and doesn't hold up opening the app.
  catchUncaughtErrors();
  useSettingsStore.subscribe((state) =>
    setLogContext({ planFolders: [...state.plans.map((plan) => plan.path), ...(state.planFolderPath ? [state.planFolderPath] : [])] }),
  );
  if (!wrongDesktopId) void startProblemLog();

  ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
    <React.StrictMode>
      {wrongDesktopId ? (
        <main className="mx-auto max-w-prose p-10 text-foreground">
          <h1 className="heading-1">Use npm run app:dev</h1>
          <p className="mt-3 text-sm">
            This development build is running as the installed Groundwork app, which would open your real plan
            folder. Quit it and start development with <code>npm run app:dev</code> instead.
          </p>
        </main>
      ) : (
        <App />
      )}
    </React.StrictMode>,
  );
}

void start();
