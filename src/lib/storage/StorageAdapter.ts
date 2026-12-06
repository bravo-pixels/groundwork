import type { z } from "zod";

/**
 * Storage operations never throw. Every outcome — success or failure — is a
 * value the caller inspects, per CLAUDE.md's "errors are values" convention.
 * The UI decides how (or whether) to surface a failure.
 */
export type StorageResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: StorageError };

type StorageErrorCode =
  /** Nothing exists at the given path. */
  | "not-found"
  /** The file's contents are not valid JSON. */
  | "invalid-json"
  /** The file (or the data about to be written) does not match its Zod schema. */
  | "schema-validation"
  /** Something else went wrong talking to the filesystem (permissions, disk full, etc). */
  | "io-error";

export interface StorageError {
  code: StorageErrorCode;
  message: string;
  /** The plan-relative path the failure was about, when there is one. */
  path?: string;
  /** The underlying error or ZodError, if any, for logging/debugging. */
  cause?: unknown;
}

export function ok<T>(value: T): StorageResult<T> {
  return { ok: true, value };
}

export function err<T = never>(error: StorageError): StorageResult<T> {
  return { ok: false, error };
}

export interface DirEntry {
  name: string;
  isDirectory: boolean;
}

/**
 * All persistence goes through this interface — feature code never calls
 * Tauri's file APIs directly (see CLAUDE.md, "Storage layer"). Every path is
 * a `/`-separated string relative to the adapter's root: the user's plan
 * folder for `FolderAdapter`, a virtual root for `InMemoryAdapter`.
 */
export interface StorageAdapter {
  /** Read the file at `path`, parse it as JSON, and validate it against `schema`. */
  readJson<T>(path: string, schema: z.ZodType<T>): Promise<StorageResult<T>>;

  /**
   * Validate `data` against `schema`, then write it to `path` as pretty-printed
   * JSON. The write is atomic: a crash mid-write cannot corrupt the existing
   * file at `path`.
   */
  writeJson<T>(
    path: string,
    schema: z.ZodType<T>,
    data: T,
  ): Promise<StorageResult<void>>;

  /** Read the raw bytes of the file at `path` (a photo or attachment). */
  readBinary(path: string): Promise<StorageResult<Uint8Array>>;

  /** Atomically write raw bytes to `path`. */
  writeBinary(path: string, data: Uint8Array): Promise<StorageResult<void>>;

  /** Delete the file or empty directory at `path`. Not an error if it doesn't exist. */
  remove(path: string): Promise<StorageResult<void>>;

  /** Whether a file or directory exists at `path`. */
  exists(path: string): Promise<StorageResult<boolean>>;

  /** List the immediate contents of the directory at `path` (not recursive). */
  listDir(path: string): Promise<StorageResult<DirEntry[]>>;

  /** Ensure the directory at `path` exists, creating parent directories as needed. */
  ensureDir(path: string): Promise<StorageResult<void>>;
}
