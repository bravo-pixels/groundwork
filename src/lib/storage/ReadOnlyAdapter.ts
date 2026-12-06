import type { z } from "zod";
import { err, type DirEntry, type StorageAdapter, type StorageResult } from "./StorageAdapter";

/**
 * Reads through to another adapter and refuses every change with `reason`.
 * Used for a plan a newer Groundwork has opened: this version would drop
 * the fields it doesn't know (docs/audit-2026-11.md, A-04). Also for a plan
 * with files in an older shape, until it's updated (docs/migrations.md).
 */
export class ReadOnlyAdapter implements StorageAdapter {
  constructor(
    private readonly inner: StorageAdapter,
    private readonly reason: string,
  ) {}

  private refuse(path: string): Promise<StorageResult<never>> {
    return Promise.resolve(err({ code: "io-error", message: this.reason, path }));
  }

  readJson<T>(path: string, schema: z.ZodType<T>): Promise<StorageResult<T>> {
    return this.inner.readJson(path, schema);
  }

  readBinary(path: string): Promise<StorageResult<Uint8Array>> {
    return this.inner.readBinary(path);
  }

  exists(path: string): Promise<StorageResult<boolean>> {
    return this.inner.exists(path);
  }

  listDir(path: string): Promise<StorageResult<DirEntry[]>> {
    return this.inner.listDir(path);
  }

  writeJson(path: string): Promise<StorageResult<void>> {
    return this.refuse(path);
  }

  writeBinary(path: string): Promise<StorageResult<void>> {
    return this.refuse(path);
  }

  remove(path: string): Promise<StorageResult<void>> {
    return this.refuse(path);
  }

  ensureDir(path: string): Promise<StorageResult<void>> {
    return this.refuse(path);
  }
}

/** How a read-only plan's message ends — trying again won't help. */
export const UPDATE_TO_CHANGE = "Update Groundwork to make changes.";

/** Why a plan opened by a newer Groundwork can't be changed, in plain words. */
export function newerVersionReason(newerVersion: string, thisVersion: string): string {
  return `This plan was last opened by Groundwork ${newerVersion}, which is newer than this one (${thisVersion}). ${UPDATE_TO_CHANGE}`;
}

/** How a plan waiting on a migration says it can't be changed yet — trying again won't help either. */
export const UPDATE_PLAN_TO_CHANGE = "Update the plan, from the note at the top of the page, to make changes.";

/** Why a plan with files in an older shape can't be changed yet (docs/migrations.md). */
export function needsUpdateReason(): string {
  return `This plan needs a small update first. ${UPDATE_PLAN_TO_CHANGE}`;
}
