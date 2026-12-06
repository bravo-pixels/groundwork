import { z } from "zod";
import {
  isPropertyMigration,
  MIGRATIONS,
  type AnyMigration,
  type Migration,
  type MigrationChange,
  type MigrationFiles,
  type PropertyMigration,
} from "@/lib/schema/migrations";
import { propertyDir } from "@/lib/schema/planPaths";
import { ok, type StorageAdapter, type StorageResult } from "./StorageAdapter";

/**
 * A file in the plan that's in an older shape, and what updating it changes.
 * For a migration over several files, `path` is the property's folder.
 */
export interface PendingMigration {
  migrationId: string;
  path: string;
  change: MigrationChange;
}

const AnyJson = z.unknown();

/**
 * Which of the plan's files need a migration (docs/migrations.md). Reads each
 * candidate file as plain JSON — no schema, so nothing is dropped — and
 * changes nothing. A file that doesn't exist needs nothing.
 */
export async function findPendingMigrations(
  adapter: StorageAdapter,
  propertyIds: readonly string[],
  migrations: readonly AnyMigration[] = MIGRATIONS,
): Promise<StorageResult<PendingMigration[]>> {
  const pending: PendingMigration[] = [];
  for (const propertyId of propertyIds) {
    for (const migration of migrations) {
      if (isPropertyMigration(migration)) {
        const files = await readMigrationFiles(adapter, migration, propertyId);
        if (!files.ok) return files;
        if (migration.needed(files.value)) {
          pending.push({ migrationId: migration.id, path: propertyDir(propertyId), change: migration.describe(files.value) });
        }
        continue;
      }
      const path = migration.path(propertyId);
      const read = await adapter.readJson(path, AnyJson);
      if (!read.ok) {
        if (read.error.code === "not-found") continue;
        return read;
      }
      if (migration.needed(read.value)) {
        pending.push({ migrationId: migration.id, path, change: migration.describe(read.value) });
      }
    }
  }
  return ok(pending);
}

/**
 * Rewrites each pending file in its new shape, each write atomic. A file is
 * read again first and every migration it still needs runs on it, in order,
 * before one write: checking an in-between shape against the file's current
 * schema would drop keys a later migration still has to read. A migration a
 * file no longer needs is skipped, so running this twice, or after a partial
 * run, is safe. The result is checked against the file's current schema
 * before it's written.
 *
 * Migrations over several files run after every single-file one, in order,
 * each reading its files again so it sees what the single-file ones wrote.
 */
export async function applyMigrations(
  adapter: StorageAdapter,
  pending: readonly PendingMigration[],
  migrations: readonly AnyMigration[] = MIGRATIONS,
): Promise<StorageResult<void>> {
  const single = migrations.filter((m): m is Migration => !isPropertyMigration(m));
  const wide = migrations.filter(isPropertyMigration);
  const wideIds = new Set(wide.map((m) => m.id));
  const paths = [...new Set(pending.filter((item) => !wideIds.has(item.migrationId)).map((item) => item.path))];
  for (const path of paths) {
    const ids = new Set(pending.filter((item) => item.path === path).map((item) => item.migrationId));
    const toRun = single.filter((m) => ids.has(m.id));
    if (toRun.length === 0) continue;
    const read = await adapter.readJson(path, AnyJson);
    if (!read.ok) {
      if (read.error.code === "not-found") continue;
      return read;
    }
    let json = read.value;
    let changed = false;
    for (const migration of toRun) {
      if (!migration.needed(json)) continue;
      json = migration.apply(json);
      changed = true;
    }
    if (!changed) continue;
    const written = await adapter.writeJson(path, toRun[toRun.length - 1]!.schema, json);
    if (!written.ok) return written;
  }

  for (const migration of wide) {
    for (const item of pending.filter((p) => p.migrationId === migration.id)) {
      const propertyId = propertyIdOf(item.path);
      if (propertyId === null) continue;
      const files = await readMigrationFiles(adapter, migration, propertyId);
      if (!files.ok) return files;
      if (!migration.needed(files.value)) continue;
      for (const write of migration.apply(files.value)) {
        const written = await adapter.writeJson(write.path, write.schema, write.json);
        if (!written.ok) return written;
      }
    }
  }
  return ok(undefined);
}

/** The property a pending migration over several files is for, from its folder's path. */
function propertyIdOf(path: string): string | null {
  const prefix = propertyDir("");
  return path.startsWith(prefix) && path.length > prefix.length ? path.slice(prefix.length) : null;
}

/**
 * The raw JSON of the files a migration over several files reads. A missing
 * file or folder is left out; so is a folder's file that isn't valid JSON,
 * which the plan already shows as unreadable. Any other failure is returned.
 */
async function readMigrationFiles(
  adapter: StorageAdapter,
  migration: PropertyMigration,
  propertyId: string,
): Promise<StorageResult<MigrationFiles>> {
  const files = new Map<string, unknown>();
  for (const path of migration.paths(propertyId)) {
    const read = await adapter.readJson(path, AnyJson);
    if (read.ok) files.set(path, read.value);
    else if (read.error.code !== "not-found") return read;
  }
  for (const folder of migration.folders(propertyId)) {
    const listed = await adapter.listDir(folder);
    if (!listed.ok) {
      if (listed.error.code === "not-found") continue;
      return listed;
    }
    for (const entry of listed.value) {
      if (entry.isDirectory || !entry.name.endsWith(".json")) continue;
      const path = `${folder}/${entry.name}`;
      const read = await adapter.readJson(path, AnyJson);
      if (read.ok) files.set(path, read.value);
      else if (read.error.code !== "not-found" && read.error.code !== "invalid-json") return read;
    }
  }
  return ok(files);
}
