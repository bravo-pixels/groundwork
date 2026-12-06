import type { z } from "zod";
import {
  err,
  ok,
  type DirEntry,
  type StorageAdapter,
  type StorageResult,
} from "./StorageAdapter";
import { ioError, notFoundError, parseAndValidateJson, schemaError } from "./errors";
import { assertSafeRelativePath, normalizePath, parentOf } from "./paths";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * An entirely in-memory `StorageAdapter`, for tests. Feature code should be
 * tested against this rather than the real filesystem (see CLAUDE.md,
 * "Testing"). It honors the same contract as `FolderAdapter`: a failed
 * `writeJson`/`writeBinary` never touches the value already stored at `path`.
 */
export class InMemoryAdapter implements StorageAdapter {
  private readonly files = new Map<string, Uint8Array>();
  private readonly dirs = new Set<string>([""]); // "" is the root, always present

  async readJson<T>(
    path: string,
    schema: z.ZodType<T>,
  ): Promise<StorageResult<T>> {
    const bytes = this.readFileBytes(path);
    if (!bytes.ok) return bytes;
    return parseAndValidateJson(path, decoder.decode(bytes.value), schema);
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
    return this.writeFileBytes(path, encoder.encode(JSON.stringify(parsed.data, null, 2)));
  }

  async readBinary(path: string): Promise<StorageResult<Uint8Array>> {
    return this.readFileBytes(path);
  }

  async writeBinary(path: string, data: Uint8Array): Promise<StorageResult<void>> {
    return this.writeFileBytes(path, data);
  }

  async remove(path: string): Promise<StorageResult<void>> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    const normalized = normalizePath(path);
    if (this.dirs.has(normalized)) {
      const hasChildren = [...this.files.keys(), ...this.dirs].some(
        (entry) => entry !== normalized && parentOf(entry) === normalized,
      );
      if (hasChildren) {
        return err(ioError(path, new Error("directory is not empty")));
      }
      this.dirs.delete(normalized);
      return ok(undefined);
    }
    this.files.delete(normalized); // no-op if absent — matches FolderAdapter
    return ok(undefined);
  }

  async exists(path: string): Promise<StorageResult<boolean>> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    const normalized = normalizePath(path);
    return ok(this.files.has(normalized) || this.dirs.has(normalized));
  }

  async listDir(path: string): Promise<StorageResult<DirEntry[]>> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    const normalized = normalizePath(path);
    if (!this.dirs.has(normalized)) {
      return err(notFoundError(path));
    }
    const entries: DirEntry[] = [];
    for (const file of this.files.keys()) {
      if (parentOf(file) === normalized) {
        entries.push({ name: file.slice(normalized.length).replace(/^\//, ""), isDirectory: false });
      }
    }
    for (const dir of this.dirs) {
      if (dir !== normalized && parentOf(dir) === normalized) {
        entries.push({ name: dir.slice(normalized.length).replace(/^\//, ""), isDirectory: true });
      }
    }
    return ok(entries);
  }

  async ensureDir(path: string): Promise<StorageResult<void>> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    this.createAncestorDirs(normalizePath(path));
    this.dirs.add(normalizePath(path));
    return ok(undefined);
  }

  // --- internals ---

  private readFileBytes(path: string): StorageResult<Uint8Array> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    const normalized = normalizePath(path);
    const bytes = this.files.get(normalized);
    if (bytes === undefined) {
      return err(notFoundError(path));
    }
    return ok(bytes);
  }

  private writeFileBytes(path: string, data: Uint8Array): StorageResult<void> {
    try {
      assertSafeRelativePath(path);
    } catch (cause) {
      return err(ioError(path, cause));
    }
    const normalized = normalizePath(path);
    this.createAncestorDirs(normalized);
    this.files.set(normalized, data);
    return ok(undefined);
  }

  private createAncestorDirs(normalized: string): void {
    let dir = parentOf(normalized);
    const toCreate: string[] = [];
    while (dir !== "" && !this.dirs.has(dir)) {
      toCreate.push(dir);
      dir = parentOf(dir);
    }
    for (const created of toCreate.reverse()) {
      this.dirs.add(created);
    }
  }
}
