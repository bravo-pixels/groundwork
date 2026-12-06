import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { StorageAdapter } from "./StorageAdapter";

const WidgetSchema = z.object({
  name: z.string(),
  count: z.number(),
});
type Widget = z.infer<typeof WidgetSchema>;

// Deliberately incompatible with WidgetSchema, for the cross-schema-read test.
const GadgetSchema = z.object({
  serial: z.string(),
});

/**
 * Runs the behavioral contract every `StorageAdapter` must satisfy —
 * schema validation, atomic-write safety, and error paths — against
 * whatever adapter `createAdapter` returns. `FolderAdapter.test.ts` and
 * `InMemoryAdapter.test.ts` both call this so the two implementations are
 * held to the exact same behavior, then add their own adapter-specific
 * tests (temp-file mechanics, path traversal, etc.) alongside it.
 */
export function runStorageAdapterContract(createAdapter: () => StorageAdapter): void {
  describe("StorageAdapter contract", () => {
    describe("readJson", () => {
      it("returns a not-found error for a path that was never written", async () => {
        const adapter = createAdapter();
        const result = await adapter.readJson("missing.json", WidgetSchema);
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("not-found");
      });

      it("round-trips data written with the same schema", async () => {
        const adapter = createAdapter();
        const widget: Widget = { name: "gizmo", count: 3 };
        const written = await adapter.writeJson("widget.json", WidgetSchema, widget);
        expect(written.ok).toBe(true);

        const read = await adapter.readJson("widget.json", WidgetSchema);
        expect(read).toEqual({ ok: true, value: widget });
      });

      it("returns a schema-validation error when the file doesn't match the given schema", async () => {
        const adapter = createAdapter();
        await adapter.writeJson("widget.json", WidgetSchema, { name: "gizmo", count: 3 });

        const read = await adapter.readJson("widget.json", GadgetSchema);
        expect(read.ok).toBe(false);
        if (!read.ok) expect(read.error.code).toBe("schema-validation");

        // The mismatched read must not have disturbed the file itself.
        const reread = await adapter.readJson("widget.json", WidgetSchema);
        expect(reread).toEqual({ ok: true, value: { name: "gizmo", count: 3 } });
      });
    });

    describe("writeJson", () => {
      it("rejects data that fails the given schema, without creating the file", async () => {
        const adapter = createAdapter();
        const result = await adapter.writeJson("widget.json", WidgetSchema, {
          name: "gizmo",
          // @ts-expect-error deliberately invalid — count must be a number
          count: "three",
        });

        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("schema-validation");

        const exists = await adapter.exists("widget.json");
        expect(exists).toEqual({ ok: true, value: false });
      });

      it("leaves the existing file untouched when an overwrite fails validation", async () => {
        const adapter = createAdapter();
        const original: Widget = { name: "gizmo", count: 3 };
        await adapter.writeJson("widget.json", WidgetSchema, original);

        const overwrite = await adapter.writeJson("widget.json", WidgetSchema, {
          // @ts-expect-error deliberately invalid — name must be a string
          name: 42,
          count: 9,
        });
        expect(overwrite.ok).toBe(false);

        const read = await adapter.readJson("widget.json", WidgetSchema);
        expect(read).toEqual({ ok: true, value: original });
      });

      it("creates parent directories that don't exist yet", async () => {
        const adapter = createAdapter();
        const result = await adapter.writeJson(
          "properties/p1/vision.json",
          WidgetSchema,
          { name: "vision", count: 1 },
        );
        expect(result.ok).toBe(true);

        const listing = await adapter.listDir("properties/p1");
        expect(listing.ok).toBe(true);
        if (listing.ok) {
          expect(listing.value).toContainEqual({ name: "vision.json", isDirectory: false });
        }
      });
    });

    describe("binary files", () => {
      it("round-trips written bytes", async () => {
        const adapter = createAdapter();
        const data = new Uint8Array([1, 2, 3, 4, 5]);
        const written = await adapter.writeBinary("photos/a.jpg", data);
        expect(written.ok).toBe(true);

        const read = await adapter.readBinary("photos/a.jpg");
        expect(read).toEqual({ ok: true, value: data });
      });

      it("returns a not-found error for a binary path that was never written", async () => {
        const adapter = createAdapter();
        const read = await adapter.readBinary("photos/missing.jpg");
        expect(read.ok).toBe(false);
        if (!read.ok) expect(read.error.code).toBe("not-found");
      });

      it("overwrites previous bytes at the same path", async () => {
        const adapter = createAdapter();
        await adapter.writeBinary("photos/a.jpg", new Uint8Array([1, 1, 1]));
        await adapter.writeBinary("photos/a.jpg", new Uint8Array([2, 2, 2]));

        const read = await adapter.readBinary("photos/a.jpg");
        expect(read).toEqual({ ok: true, value: new Uint8Array([2, 2, 2]) });
      });
    });

    describe("exists / remove", () => {
      it("reports false before a write and true after", async () => {
        const adapter = createAdapter();
        expect(await adapter.exists("widget.json")).toEqual({ ok: true, value: false });
        await adapter.writeJson("widget.json", WidgetSchema, { name: "gizmo", count: 1 });
        expect(await adapter.exists("widget.json")).toEqual({ ok: true, value: true });
      });

      it("removes an existing file", async () => {
        const adapter = createAdapter();
        await adapter.writeJson("widget.json", WidgetSchema, { name: "gizmo", count: 1 });

        const removed = await adapter.remove("widget.json");
        expect(removed.ok).toBe(true);
        expect(await adapter.exists("widget.json")).toEqual({ ok: true, value: false });

        const read = await adapter.readJson("widget.json", WidgetSchema);
        expect(read.ok).toBe(false);
        if (!read.ok) expect(read.error.code).toBe("not-found");
      });

      it("succeeds as a no-op when removing a path that was never there", async () => {
        const adapter = createAdapter();
        const result = await adapter.remove("never-existed.json");
        expect(result).toEqual({ ok: true, value: undefined });
      });
    });

    describe("listDir / ensureDir", () => {
      it("returns a not-found error for a directory that doesn't exist", async () => {
        const adapter = createAdapter();
        const result = await adapter.listDir("nope");
        expect(result.ok).toBe(false);
        if (!result.ok) expect(result.error.code).toBe("not-found");
      });

      it("lists directories created with ensureDir", async () => {
        const adapter = createAdapter();
        const created = await adapter.ensureDir("properties/p1/photos");
        expect(created.ok).toBe(true);

        const topLevel = await adapter.listDir("properties");
        expect(topLevel).toEqual({ ok: true, value: [{ name: "p1", isDirectory: true }] });

        const nested = await adapter.listDir("properties/p1");
        expect(nested).toEqual({ ok: true, value: [{ name: "photos", isDirectory: true }] });
      });
    });
  });
}
