import type { z } from "zod";

/**
 * One change to the shape of saved data (docs/migrations.md). It works on a
 * file's raw JSON, before Zod sees it, so the current schemas only ever
 * describe the current shape. Each one tells from the file itself whether it
 * is needed, and running it on a file that's already done changes nothing.
 */
export interface Migration {
  /** Dated and named, e.g. `2026-12-goal-categories`. */
  id: string;
  /** The file it looks at in each property folder. */
  path: (propertyId: string) => string;
  /** The file's schema once migrated; the result is checked against it before it's written. */
  schema: z.ZodType;
  /** Whether this file is in the old shape. */
  needed: (json: unknown) => boolean;
  /** In plain words, what happens to this person's data: a line, and the items it touches. */
  describe: (json: unknown) => MigrationChange;
  /** Old JSON in, new JSON out. Pure: never changes `json`. */
  apply: (json: unknown) => unknown;
}

/**
 * A change that spans several files of one property (docs/migrations.md,
 * *Migrations over several files*): it reads fixed files and every `.json` in
 * some folders, all at once, and says which files to write, in order. Opening
 * a plan runs every single-file migration first, so this sees each file in
 * its current shape. Like a single-file migration, it tells from the files
 * whether it is needed, and running it again on what it wrote changes nothing.
 */
export interface PropertyMigration {
  kind: "property";
  /** Dated and named, e.g. `2026-12-action-photo-points`. */
  id: string;
  /** The files it reads in a property folder. One that doesn't exist is left out of `files`. */
  paths: (propertyId: string) => string[];
  /** Folders whose `.json` files it reads too. A file that isn't valid JSON is left out. */
  folders: (propertyId: string) => string[];
  /** Whether these files are in the old shape. */
  needed: (files: MigrationFiles) => boolean;
  /** In plain words, what happens to this person's data. */
  describe: (files: MigrationFiles) => MigrationChange;
  /**
   * The files to write, in the order to write them, each checked against its
   * schema first. Pure: never changes `files`. Ordered so that a run stopped
   * part-way can run again and finish the same way.
   */
  apply: (files: MigrationFiles) => MigrationWrite[];
}

/** A property's files a migration read, by path: their raw JSON. */
export type MigrationFiles = ReadonlyMap<string, unknown>;

export interface MigrationWrite {
  path: string;
  schema: z.ZodType;
  json: unknown;
}

export type AnyMigration = Migration | PropertyMigration;

export function isPropertyMigration(migration: AnyMigration): migration is PropertyMigration {
  return "kind" in migration && migration.kind === "property";
}

export interface MigrationChange {
  summary: string;
  items: string[];
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
