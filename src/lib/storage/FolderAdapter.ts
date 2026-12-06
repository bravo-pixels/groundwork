import type { z } from "zod";
import { dirname, join } from "@tauri-apps/api/path";
import {
  exists as fsExists,
  mkdir,
  readDir,
  readFile,
  readTextFile,
  remove as fsRemove,
  rename,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import {
  err,
  ok,
  type DirEntry,
  type StorageAdapter,
  type StorageResult,
} from "./StorageAdapter";
import { ioError, notFoundError, parseAndValidateJson, schemaError } from "./errors";
import { assertSafeRelativePath, segments } from "./paths";

/**
 * Reads and writes files inside a single root directory on disk — the user's
 * chosen plan folder — via Tauri's `fs` plugin. Every write goes to a temp
 * file first, then an atomic rename, so a crash mid-write can never corrupt
 * the file that was already at `path` (see CLAUDE.md, "Storage layer").
 */
export class FolderAdapter implements StorageAdapter {
  /** The last change queued for each path, so changes to one file land in the order they were made. */
  private readonly queues = new Map<string, Promise<unknown>>();

  constructor(private readonly root: string) {}

  /**
   * Runs `change` once every earlier change to `path` has finished. Without
   * this, two saves of one file race, and the older can land last
   * (docs/audit-2026-11.md, A-06).
   */
  private inOrder<T>(path: string, change: () => Promise<T>): Promise<T> {
    const key = segments(path).join("/");
    const run = (this.queues.get(key) ?? Promise.resolve()).then(change, change);
    const settled = run.then(
      () => undefined,
      () => undefined,
    );
    this.queues.set(key, settled);
    void settled.then(() => {
      if (this.queues.get(key) === settled) this.queues.delete(key);
    });
    return run;
  }

  async readJson<T>(
    path: string,
    schema: z.ZodType<T>,
  ): Promise<StorageResult<T>> {
    const text = await this.readText(path);
    if (!text.ok) return text;
    return parseAndValidateJson(path, text.value, schema);
  }

  async writeJson<T>(
    path: string,
    schema: z.ZodType<T>,
    data: T,
  ): Promise<StorageResult<void>> {
    const parsed = schema.safeParse(data);
    if (!parsed.success) {
      return err(schemaError(path, parsed.error));
    }
    const text = JSON.stringify(parsed.data, null, 2);
    return this.inOrder(path, () => this.writeAtomic(path, (tempAbsolute) => writeTextFile(tempAbsolute, text)));
  }

  async readBinary(path: string): Promise<StorageResult<Uint8Array>> {
    try {
      const absolute = await this.absolute(path);
      if (!(await fsExists(absolute))) {
        return err(notFoundError(path));
      }
      return ok(await readFile(absolute));
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  async writeBinary(path: string, data: Uint8Array): Promise<StorageResult<void>> {
    return this.inOrder(path, () => this.writeAtomic(path, (tempAbsolute) => writeFile(tempAbsolute, data)));
  }

  async remove(path: string): Promise<StorageResult<void>> {
    return this.inOrder(path, () => this.removeNow(path));
  }

  private async removeNow(path: string): Promise<StorageResult<void>> {
    try {
      const absolute = await this.absolute(path);
      if (!(await fsExists(absolute))) {
        return ok(undefined);
      }
      await fsRemove(absolute);
      return ok(undefined);
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  async exists(path: string): Promise<StorageResult<boolean>> {
    try {
      const absolute = await this.absolute(path);
      return ok(await fsExists(absolute));
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  async listDir(path: string): Promise<StorageResult<DirEntry[]>> {
    try {
      const absolute = await this.absolute(path);
      if (!(await fsExists(absolute))) {
        return err(notFoundError(path));
      }
      const entries = await readDir(absolute);
      return ok(
        entries.map((entry) => ({ name: entry.name, isDirectory: entry.isDirectory })),
      );
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  async ensureDir(path: string): Promise<StorageResult<void>> {
    try {
      const absolute = await this.absolute(path);
      await mkdir(absolute, { recursive: true });
      return ok(undefined);
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  private async absolute(path: string): Promise<string> {
    assertSafeRelativePath(path);
    return join(this.root, ...segments(path));
  }

  private async readText(path: string): Promise<StorageResult<string>> {
    try {
      const absolute = await this.absolute(path);
      if (!(await fsExists(absolute))) {
        return err(notFoundError(path));
      }
      return ok(await readTextFile(absolute));
    } catch (cause) {
      return err(ioError(path, cause));
    }
  }

  /**
   * Writes to a temp file beside `path` via `write`, then renames it into
   * place. If anything fails before the rename, the file already at `path`
   * (if any) is untouched; the temp file is cleaned up on a best-effort basis.
   */
  private async writeAtomic(
    path: string,
    write: (tempAbsolutePath: string) => Promise<void>,
  ): Promise<StorageResult<void>> {
    let tempAbsolute: string | undefined;
    try {
      const absolute = await this.absolute(path);
      const dir = await dirname(absolute);
      await mkdir(dir, { recursive: true });
      tempAbsolute = `${absolute}.tmp-${crypto.randomUUID()}`;
      await write(tempAbsolute);
      await rename(tempAbsolute, absolute);
      return ok(undefined);
    } catch (cause) {
      if (tempAbsolute) {
        await fsRemove(tempAbsolute).catch(() => {
          // Best-effort cleanup — the original error below is what matters.
        });
      }
      return err(ioError(path, cause));
    }
  }
}
