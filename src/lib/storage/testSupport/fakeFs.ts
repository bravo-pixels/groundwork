/**
 * A minimal in-memory stand-in for `@tauri-apps/plugin-fs`, used to unit
 * test `FolderAdapter` without a real Tauri runtime (its functions call
 * through Tauri's IPC bridge, which doesn't exist under Vitest). Mirrors
 * just enough real filesystem behavior for that: writing requires the
 * parent directory to already exist, removing or renaming a missing path
 * throws, etc.
 *
 * Test files redirect the real module to this one with
 * `vi.mock("@tauri-apps/plugin-fs", () => import("./testSupport/fakeFs"))`
 * and import `{ fakeFs }` directly for setup and assertions.
 */

type Entry = { kind: "file"; data: Uint8Array } | { kind: "dir" };

function normalize(path: string): string {
  return path
    .split("/")
    .filter((segment) => segment.length > 0)
    .join("/");
}

function parentOf(path: string): string {
  const parts = normalize(path).split("/").filter(Boolean);
  return parts.slice(0, -1).join("/");
}

class FakeFileSystem {
  private entries = new Map<string, Entry>([["", { kind: "dir" }]]);
  private pendingFailures = new Map<string, unknown>();
  private pendingDelays = new Map<string, number>();

  reset(): void {
    this.entries.clear();
    this.entries.set("", { kind: "dir" });
    this.pendingFailures.clear();
    this.pendingDelays.clear();
  }

  /**
   * Test setup helper: makes the *next* call to `operation` wait `ms` first —
   * for making one write finish after a later one would.
   */
  delayNext(operation: "writeTextFile" | "writeFile", ms: number): void {
    this.pendingDelays.set(operation, ms);
  }

  private async maybeWait(operation: string): Promise<void> {
    const ms = this.pendingDelays.get(operation);
    if (ms === undefined) return;
    this.pendingDelays.delete(operation);
    await new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Test setup helper: makes the *next* call to `operation` throw `error`
   * instead of doing its normal work — for simulating a crash partway
   * through an atomic write (e.g. `failNext("rename")`).
   */
  failNext(operation: "mkdir" | "writeTextFile" | "writeFile" | "rename", error?: unknown): void {
    this.pendingFailures.set(operation, error ?? new Error(`simulated ${operation} failure`));
  }

  private maybeThrow(operation: string): void {
    if (this.pendingFailures.has(operation)) {
      const error = this.pendingFailures.get(operation);
      this.pendingFailures.delete(operation);
      throw error;
    }
  }

  /** Test setup helper: seed a text or binary file, creating any missing ancestor directories. */
  seedFile(path: string, contents: string | Uint8Array): void {
    const normalized = normalize(path);
    this.seedDir(parentOf(normalized));
    const data = typeof contents === "string" ? new TextEncoder().encode(contents) : contents;
    this.entries.set(normalized, { kind: "file", data });
  }

  /** Test setup helper: seed an (empty, unless files are added under it) directory. */
  seedDir(path: string): void {
    const normalized = normalize(path);
    const parts = normalized.split("/").filter(Boolean);
    let built = "";
    for (const part of parts) {
      built = built === "" ? part : `${built}/${part}`;
      if (!this.entries.has(built)) {
        this.entries.set(built, { kind: "dir" });
      }
    }
  }

  fileText(path: string): string | undefined {
    const entry = this.entries.get(normalize(path));
    return entry?.kind === "file" ? new TextDecoder().decode(entry.data) : undefined;
  }

  hasEntry(path: string): boolean {
    return this.entries.has(normalize(path));
  }

  /** All entry keys currently tracked — mainly for asserting temp files were cleaned up. */
  allPaths(): string[] {
    return [...this.entries.keys()];
  }

  // --- plugin-fs-shaped API ---

  async exists(path: string): Promise<boolean> {
    return this.entries.has(normalize(path));
  }

  async mkdir(path: string, options?: { recursive?: boolean }): Promise<void> {
    this.maybeThrow("mkdir");
    const normalized = normalize(path);
    if (this.entries.get(normalized)?.kind === "dir") return;
    if (options?.recursive) {
      this.seedDir(normalized);
      return;
    }
    const parent = parentOf(normalized);
    if (parent !== "" && this.entries.get(parent)?.kind !== "dir") {
      throw new Error(`ENOENT: parent directory "${parent}" does not exist`);
    }
    this.entries.set(normalized, { kind: "dir" });
  }

  async readTextFile(path: string): Promise<string> {
    const entry = this.entries.get(normalize(path));
    if (entry?.kind !== "file") {
      throw new Error(`ENOENT: no such file "${path}"`);
    }
    return new TextDecoder().decode(entry.data);
  }

  async readFile(path: string): Promise<Uint8Array> {
    const entry = this.entries.get(normalize(path));
    if (entry?.kind !== "file") {
      throw new Error(`ENOENT: no such file "${path}"`);
    }
    return entry.data;
  }

  async writeTextFile(path: string, contents: string): Promise<void> {
    this.maybeThrow("writeTextFile");
    await this.maybeWait("writeTextFile");
    this.writeFileRaw(path, new TextEncoder().encode(contents));
  }

  async writeFile(path: string, data: Uint8Array): Promise<void> {
    this.maybeThrow("writeFile");
    await this.maybeWait("writeFile");
    this.writeFileRaw(path, data);
  }

  private writeFileRaw(path: string, data: Uint8Array): void {
    const normalized = normalize(path);
    const parent = parentOf(normalized);
    if (parent !== "" && this.entries.get(parent)?.kind !== "dir") {
      throw new Error(`ENOENT: parent directory "${parent}" does not exist`);
    }
    this.entries.set(normalized, { kind: "file", data });
  }

  async remove(path: string): Promise<void> {
    const normalized = normalize(path);
    if (!this.entries.has(normalized)) {
      throw new Error(`ENOENT: no such file or directory "${path}"`);
    }
    this.entries.delete(normalized);
  }

  async rename(oldPath: string, newPath: string): Promise<void> {
    this.maybeThrow("rename");
    const from = normalize(oldPath);
    const entry = this.entries.get(from);
    if (!entry) {
      throw new Error(`ENOENT: no such file or directory "${oldPath}"`);
    }
    this.entries.delete(from);
    this.entries.set(normalize(newPath), entry);
  }

  async readDir(
    path: string,
  ): Promise<Array<{ name: string; isDirectory: boolean; isFile: boolean; isSymlink: boolean }>> {
    const normalized = normalize(path);
    if (this.entries.get(normalized)?.kind !== "dir") {
      throw new Error(`ENOENT: no such directory "${path}"`);
    }
    const results: Array<{ name: string; isDirectory: boolean; isFile: boolean; isSymlink: boolean }> =
      [];
    for (const [key, entry] of this.entries) {
      if (key !== normalized && parentOf(key) === normalized) {
        const name = key.slice(normalized.length).replace(/^\//, "");
        results.push({
          name,
          isDirectory: entry.kind === "dir",
          isFile: entry.kind === "file",
          isSymlink: false,
        });
      }
    }
    return results;
  }
}

export const fakeFs = new FakeFileSystem();

// Re-exported with the same names/signatures `FolderAdapter.ts` imports from
// `@tauri-apps/plugin-fs`, bound to the one shared `fakeFs` instance above.
export const exists = fakeFs.exists.bind(fakeFs);
export const mkdir = fakeFs.mkdir.bind(fakeFs);
export const readTextFile = fakeFs.readTextFile.bind(fakeFs);
export const readFile = fakeFs.readFile.bind(fakeFs);
export const writeTextFile = fakeFs.writeTextFile.bind(fakeFs);
export const writeFile = fakeFs.writeFile.bind(fakeFs);
export const remove = fakeFs.remove.bind(fakeFs);
export const rename = fakeFs.rename.bind(fakeFs);
export const readDir = fakeFs.readDir.bind(fakeFs);
