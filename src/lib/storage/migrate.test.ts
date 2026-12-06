import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { Migration, PropertyMigration } from "@/lib/schema/migrations";
import { InMemoryAdapter } from "./InMemoryAdapter";
import { applyMigrations, findPendingMigrations } from "./migrate";
import type { StorageAdapter } from "./StorageAdapter";

const Loose = z.record(z.string(), z.unknown());
const encode = (json: unknown) => new TextEncoder().encode(JSON.stringify(json));

async function put(adapter: InMemoryAdapter, path: string, json: unknown) {
  await adapter.writeBinary(path, encode(json));
}

async function read(adapter: StorageAdapter, path: string): Promise<unknown> {
  const result = await adapter.readJson(path, Loose);
  return result.ok ? result.value : null;
}

/** Marks every `.json` in `notes/` done, then the index file, counting the notes it saw. */
const markNotes: PropertyMigration = {
  kind: "property",
  id: "test-mark-notes",
  paths: (p) => [`properties/${p}/index.json`],
  folders: (p) => [`properties/${p}/notes`],
  needed: (files) => [...files.values()].some((json) => (json as { done?: boolean }).done === false),
  describe: (files) => ({ summary: `${files.size} files`, items: [] }),
  apply: (files) =>
    [...files]
      .filter(([path]) => path.includes("/notes/"))
      .map(([path, json]) => ({ path, schema: Loose, json: { ...(json as object), done: true } }))
      .concat(
        [...files]
          .filter(([path]) => path.endsWith("index.json"))
          .map(([path, json]) => ({ path, schema: Loose, json: { ...(json as object), done: true, seen: files.size - 1 } })),
      ),
};

/** A single-file migration on the index, which the one above must see already done. */
const renameIndex: Migration = {
  id: "test-rename-index",
  path: (p) => `properties/${p}/index.json`,
  schema: Loose,
  needed: (json) => typeof json === "object" && json !== null && "old" in json,
  describe: () => ({ summary: "rename", items: [] }),
  apply: (json) => {
    const { old, ...rest } = json as { old: unknown };
    return { ...rest, renamed: old };
  },
};

async function plan() {
  const adapter = new InMemoryAdapter();
  await put(adapter, "properties/p1/index.json", { done: false, old: 1 });
  await put(adapter, "properties/p1/notes/a.json", { done: false });
  await put(adapter, "properties/p1/notes/b.json", { done: false });
  await adapter.writeBinary("properties/p1/notes/broken.json", new TextEncoder().encode("{ not json"));
  await adapter.writeBinary("properties/p1/notes/photo.jpg", new Uint8Array([1, 2, 3]));
  return adapter;
}

describe("migrations over several files", () => {
  it("reads the named files and the folder's JSON together, leaving out what isn't valid JSON", async () => {
    const adapter = await plan();
    const found = await findPendingMigrations(adapter, ["p1"], [markNotes]);
    expect(found).toEqual({
      ok: true,
      value: [{ migrationId: "test-mark-notes", path: "properties/p1", change: { summary: "3 files", items: [] } }],
    });
  });

  it("needs nothing where the files and folder don't exist", async () => {
    const found = await findPendingMigrations(new InMemoryAdapter(), ["p1"], [markNotes]);
    expect(found).toEqual({ ok: true, value: [] });
  });

  it("writes every file it returns, after the single-file migrations have run", async () => {
    const adapter = await plan();
    const migrations = [markNotes, renameIndex];
    const found = await findPendingMigrations(adapter, ["p1"], migrations);
    expect(found.ok && found.value.map((item) => item.migrationId)).toEqual(["test-mark-notes", "test-rename-index"]);

    expect(await applyMigrations(adapter, found.ok ? found.value : [], migrations)).toEqual({ ok: true, value: undefined });

    expect(await read(adapter, "properties/p1/index.json")).toEqual({ done: true, renamed: 1, seen: 2 });
    expect(await read(adapter, "properties/p1/notes/a.json")).toEqual({ done: true });
    expect(await read(adapter, "properties/p1/notes/b.json")).toEqual({ done: true });
    expect(await findPendingMigrations(adapter, ["p1"], migrations)).toEqual({ ok: true, value: [] });
  });

  it("stops at a failed write, and a second run finishes", async () => {
    const adapter = await plan();
    const failing: StorageAdapter = Object.assign(Object.create(Object.getPrototypeOf(adapter)), adapter, {
      writeJson: async (path: string, schema: z.ZodType, json: unknown) =>
        path.endsWith("b.json")
          ? { ok: false as const, error: { code: "io-error" as const, message: "simulated write failure" } }
          : adapter.writeJson(path, schema, json),
    });
    const found = await findPendingMigrations(adapter, ["p1"], [markNotes]);
    const pending = found.ok ? found.value : [];

    expect((await applyMigrations(failing, pending, [markNotes])).ok).toBe(false);
    expect(await read(adapter, "properties/p1/notes/a.json")).toEqual({ done: true });
    expect(await read(adapter, "properties/p1/index.json")).toEqual({ done: false, old: 1 });

    expect((await applyMigrations(adapter, pending, [markNotes])).ok).toBe(true);
    expect(await read(adapter, "properties/p1/notes/b.json")).toEqual({ done: true });
    expect(await read(adapter, "properties/p1/index.json")).toMatchObject({ done: true });
  });
});
