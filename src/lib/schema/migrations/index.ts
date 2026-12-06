import { actionPhotoPoints } from "./actionPhotoPoints";
import { actionPriority } from "./actionPriority";
import { actualStart } from "./actualStart";
import { goalCategories } from "./goalCategories";
import type { AnyMigration } from "./migration";

/**
 * Every migration, oldest first (docs/migrations.md). A new one goes at the end.
 * Migrations over several files run after every single-file one.
 */
export const MIGRATIONS: readonly AnyMigration[] = [goalCategories, actionPriority, actualStart, actionPhotoPoints];

export type { AnyMigration, Migration, MigrationChange, MigrationFiles, MigrationWrite, PropertyMigration } from "./migration";
export { isPropertyMigration } from "./migration";
