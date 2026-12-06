/**
 * Development-only stand-in for the Tauri runtime, so the app can run in an
 * ordinary browser against `npm run dev` — for the Playwright smoke tests in
 * `e2e/` and for previewing the UI in a browser pane. `main.tsx` installs it
 * only when `import.meta.env.DEV` is true *and* the real Tauri bridge is
 * missing, so it never reaches a production build or the real desktop app.
 *
 * It answers just the IPC commands Groundwork actually sends (the `fs`,
 * `path`, and `dialog` plugin calls `FolderAdapter` and `planFolder.ts` make,
 * plus our own commands) from an in-memory filesystem that is
 * mirrored to `localStorage`, so a plan survives a page reload. Anything else
 * throws, loudly, so a new Tauri call can't silently do nothing here.
 *
 * Opened with `?sample` in the address, it first replaces that filesystem
 * with the made-up sample plan (docs/sample-plan.md).
 *
 * Tauri's own `mockIPC` (from `@tauri-apps/api/mocks`) isn't used because it
 * drops invoke's third argument — and `writeTextFile`/`writeFile` send their
 * target path there, as a header.
 */

import { log } from "@/lib/log";

/** Where the fake folder picker "chooses" — a stand-in for a real folder the user would pick. */
const BROWSER_PLAN_FOLDER = "/browser-preview/plan";
const CONFIG_DIR = "/browser-preview/config";
const BACKUPS_DIR = "/browser-preview/backups";
const RESTORE_DIR = "/browser-preview/restored";
/** Where the fake save dialog puts a calendar file (docs/calendar.md). */
const CALENDAR_DIR = "/browser-preview/calendar";
const STORAGE_KEY = "groundwork:browser-shim-fs";

type Entry = { kind: "file"; data: number[] } | { kind: "dir" };

function normalize(path: string): string {
  return "/" + path.split("/").filter((s) => s.length > 0 && s !== ".").join("/");
}

function parentOf(path: string): string {
  const parts = normalize(path).split("/").filter(Boolean);
  return "/" + parts.slice(0, -1).join("/");
}

function loadEntries(): Map<string, Entry> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return new Map(JSON.parse(raw) as [string, Entry][]);
  } catch {
    // Unreadable or blocked storage — start empty rather than fail to boot.
  }
  return new Map([["/", { kind: "dir" }]]);
}

function saveEntries(entries: Map<string, Entry>): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...entries]));
  } catch {
    // Persistence is a convenience here; the in-memory copy still works.
  }
}

function notFound(path: string): Error {
  return new Error(`No such file or directory: ${path}`);
}

function createFs() {
  const entries = loadEntries();

  function mkdirp(path: string): void {
    let built = "";
    for (const part of normalize(path).split("/").filter(Boolean)) {
      built += "/" + part;
      const existing = entries.get(built);
      if (existing?.kind === "file") throw new Error(`Not a directory: ${built}`);
      if (!existing) entries.set(built, { kind: "dir" });
    }
  }

  function writeBytes(path: string, bytes: Uint8Array): void {
    const target = normalize(path);
    if (entries.get(parentOf(target))?.kind !== "dir") throw notFound(parentOf(target));
    entries.set(target, { kind: "file", data: Array.from(bytes) });
    saveEntries(entries);
  }

  function readBytes(path: string): number[] {
    const entry = entries.get(normalize(path));
    if (entry?.kind !== "file") throw notFound(path);
    return entry.data;
  }

  return {
    /** Empties the filesystem — before loading the sample plan. */
    clear() {
      entries.clear();
      entries.set("/", { kind: "dir" });
      saveEntries(entries);
    },
    exists: (path: string) => entries.has(normalize(path)),
    mkdir(path: string) {
      mkdirp(path);
      saveEntries(entries);
    },
    readDir(path: string) {
      const dir = normalize(path);
      if (entries.get(dir)?.kind !== "dir") throw notFound(path);
      const prefix = dir === "/" ? "/" : dir + "/";
      return [...entries]
        .filter(([p]) => p !== dir && p.startsWith(prefix) && !p.slice(prefix.length).includes("/"))
        .map(([p, e]) => ({
          name: p.slice(prefix.length),
          isDirectory: e.kind === "dir",
          isFile: e.kind === "file",
          isSymlink: false,
        }));
    },
    readBytes,
    writeBytes,
    remove(path: string) {
      const target = normalize(path);
      if (!entries.has(target)) throw notFound(path);
      for (const p of [...entries.keys()]) {
        if (p === target || p.startsWith(target + "/")) entries.delete(p);
      }
      saveEntries(entries);
    },
    rename(from: string, to: string) {
      const entry = entries.get(normalize(from));
      if (!entry) throw notFound(from);
      if (entries.get(parentOf(to))?.kind !== "dir") throw notFound(parentOf(to));
      entries.delete(normalize(from));
      entries.set(normalize(to), entry);
      saveEntries(entries);
    },

    // A pretend zip: an empty file, with its contents kept under `<zip>!/`.
    zip(source: string, dest: string) {
      const root = normalize(source) + "/";
      const zip = normalize(dest);
      const top = zip.split("/").pop()!.replace(/\.zip$/, "");
      let count = 0;
      entries.set(zip, { kind: "file", data: [] });
      for (const [p, e] of [...entries]) {
        if (e.kind === "file" && p.startsWith(root)) {
          entries.set(`${zip}!/${top}/${p.slice(root.length)}`, e);
          count++;
        }
      }
      saveEntries(entries);
      return count;
    },
    listZip(zip: string) {
      const prefix = `${normalize(zip)}!/`;
      return [...entries.keys()].filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length));
    },
    latestZip: () => [...entries.keys()].filter((p) => p.endsWith(".zip")).pop() ?? null,
    /** The most recently made folder under `dir` holding a plan. */
    latestPlanIn: (dir: string) =>
      [...entries.keys()]
        .filter((p) => p.startsWith(`${dir}/`) && !p.includes("!/") && p.endsWith("/groundwork.json"))
        .map(parentOf)
        .pop() ?? null,
    unzip(zip: string, parent: string, name: string, prefix: string): [string, number] {
      let folder = `${normalize(parent)}/${name}`;
      for (let n = 2; entries.has(folder); n++) folder = `${normalize(parent)}/${name} ${n}`;
      mkdirp(folder);
      const inZip = `${normalize(zip)}!/${prefix ? `${prefix}/` : ""}`;
      let count = 0;
      for (const [p, e] of [...entries]) {
        if (!p.startsWith(inZip)) continue;
        const target = `${folder}/${p.slice(inZip.length)}`;
        mkdirp(parentOf(target));
        entries.set(target, e);
        count++;
      }
      saveEntries(entries);
      return [folder, count];
    },
  };
}

type Args = Record<string, unknown>;
type InvokeOptions = { headers?: Record<string, string> };

function headerPath(options: InvokeOptions | undefined): string {
  const encoded = options?.headers?.path;
  if (!encoded) throw new Error("write call is missing its path header");
  return decodeURIComponent(encoded);
}

type Fs = ReturnType<typeof createFs>;

/**
 * With `?sample` in the address: replace the pretend plan folder with the
 * sample plan, remember it as the plan folder (so onboarding is skipped),
 * and drop `?sample` so a reload keeps any edits.
 */
async function loadSamplePlanIfAsked(fs: Fs): Promise<void> {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("sample")) return;
  const { samplePlanFiles } = await import("./samplePlan");
  const files = await samplePlanFiles();

  fs.clear();
  fs.mkdir(CONFIG_DIR);
  for (const [path, bytes] of files) {
    const target = `${BROWSER_PLAN_FOLDER}/${path}`;
    fs.mkdir(parentOf(target));
    fs.writeBytes(target, bytes);
  }
  const settings = JSON.stringify({ planFolderPath: BROWSER_PLAN_FOLDER });
  fs.writeBytes(`${CONFIG_DIR}/app-settings.json`, new TextEncoder().encode(settings));

  url.searchParams.delete("sample");
  window.history.replaceState(null, "", url);
  log.info(`Loaded the sample plan (${files.length} files) into ${BROWSER_PLAN_FOLDER}.`);
}

export async function installBrowserShim(): Promise<void> {
  const fs = createFs();
  fs.mkdir(CONFIG_DIR);
  await loadSamplePlanIfAsked(fs);

  async function invoke(cmd: string, args: unknown, options?: InvokeOptions): Promise<unknown> {
    const a = (args ?? {}) as Args;
    switch (cmd) {
      case "plugin:path|resolve_directory":
        return CONFIG_DIR;
      case "plugin:path|join":
        return normalize((a.paths as string[]).join("/"));
      case "plugin:path|dirname":
        return parentOf(a.path as string);

      case "plugin:fs|exists":
        return fs.exists(a.path as string);
      case "plugin:fs|mkdir":
        return fs.mkdir(a.path as string);
      case "plugin:fs|read_dir":
        return fs.readDir(a.path as string);
      case "plugin:fs|read_file":
      case "plugin:fs|read_text_file":
        return fs.readBytes(a.path as string);
      case "plugin:fs|write_file":
      case "plugin:fs|write_text_file":
        return fs.writeBytes(headerPath(options), args as Uint8Array);
      case "plugin:fs|remove":
        return fs.remove(a.path as string);
      case "plugin:fs|rename":
        return fs.rename(a.oldPath as string, a.newPath as string);

      case "plugin:dialog|open": {
        const options = (a.options ?? {}) as { directory?: boolean; title?: string };
        if (!options.directory) return fs.latestZip();
        if (options.title === "Open a plan folder" || options.title === "Find this plan's folder") {
          return fs.latestPlanIn(RESTORE_DIR);
        }
        const folder =
          options.title === "Choose your plan folder"
            ? BROWSER_PLAN_FOLDER
            : options.title === "Choose where to save your backups"
              ? BACKUPS_DIR
              : RESTORE_DIR;
        fs.mkdir(folder);
        return folder;
      }
      case "plugin:dialog|save": {
        const options = a.options as { defaultPath: string; title?: string };
        const folder = options.title === "Add to calendar" ? CALENDAR_DIR : BACKUPS_DIR;
        fs.mkdir(folder);
        return `${folder}/${options.defaultPath}`;
      }

      case "plugin:opener|open_url":
        window.open(a.url as string, "_blank", "noopener");
        return null;

      // A browser can't hand a file to another app or show it in Finder; it says so instead.
      case "plugin:opener|open_path":
      case "plugin:opener|reveal_item_in_dir":
        throw new Error("Opening files outside the app needs the desktop app.");

      // No update, unless a version to pretend is available has been stored:
      // localStorage.setItem("groundwork:pretend-update", "9.0.0")
      case "plugin:app|bundle_type":
        return "app";
      case "plugin:updater|check": {
        const version = localStorage.getItem("groundwork:pretend-update");
        return version ? { rid: 0, currentVersion: __APP_VERSION__, version, rawJson: {} } : null;
      }
      case "plugin:updater|download_and_install":
        throw new Error("Installing an update needs the desktop app.");
      case "plugin:process|restart":
      case "plugin:resources|close":
        return null;

      case "set_plan_folder_scope":
        return null; // there's no scope to grant in a browser

      case "zip_folder":
        return fs.zip(a.source as string, a.dest as string);
      case "list_zip":
        return fs.listZip(a.zip as string);
      case "unzip_to_folder":
        return fs.unzip(a.zip as string, a.parent as string, a.name as string, a.prefix as string);
    }
    throw new Error(`browserShim: no stand-in for Tauri command "${cmd}"`);
  }

  // The same globals the real Tauri webview injects, minimally — enough
  // for `@tauri-apps/api/core`'s `invoke` to route through the function above.
  let nextCallbackId = 1;
  const callbacks = new Map<number, (data: unknown) => void>();
  Object.assign(window, {
    __TAURI_INTERNALS__: {
      invoke,
      transformCallback(callback?: (data: unknown) => void) {
        const id = nextCallbackId++;
        if (callback) callbacks.set(id, callback);
        return id;
      },
      unregisterCallback: (id: number) => callbacks.delete(id),
      runCallback: (id: number, data: unknown) => callbacks.get(id)?.(data),
      callbacks,
      metadata: { currentWindow: { label: "main" }, currentWebview: { windowLabel: "main", label: "main" } },
    },
  });

  log.info(`Running without Tauri — using the browser stand-in, with the plan folder at ${BROWSER_PLAN_FOLDER}.`);
}
