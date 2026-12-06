/**
 * Shared helpers for the relative, `/`-separated paths that `StorageAdapter`
 * methods take. Kept framework-free so both `FolderAdapter` and
 * `InMemoryAdapter` normalize and validate paths the same way.
 */

/** Splits a relative path into its non-empty segments, trimming stray slashes. */
export function segments(path: string): string[] {
  return path.split("/").filter((segment) => segment.length > 0);
}

/** A normalized `/`-separated form of `path`, with no leading, trailing, or doubled slashes. */
export function normalizePath(path: string): string {
  return segments(path).join("/");
}

/** The parent directory of `path` ("" if `path` is already at the root). */
export function parentOf(path: string): string {
  const parts = segments(path);
  return parts.slice(0, -1).join("/");
}

/**
 * Rejects paths that could escape the adapter's root — empty paths, absolute
 * paths, and `..` segments. Every `StorageAdapter` method should call this
 * before touching the filesystem (or the in-memory store).
 */
export function assertSafeRelativePath(path: string): void {
  if (path.trim().length === 0) {
    throw new Error("Storage path must not be empty.");
  }
  if (path.startsWith("/")) {
    throw new Error(`Storage path must be relative, got "${path}".`);
  }
  if (segments(path).includes("..")) {
    throw new Error(`Storage path must not contain "..", got "${path}".`);
  }
}
