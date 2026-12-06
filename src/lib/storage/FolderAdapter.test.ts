import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

// FolderAdapter talks to Tauri's fs/path APIs, which only work inside a real
// Tauri webview (they cross the IPC bridge). Redirect both to deterministic,
// in-memory fakes so we're testing FolderAdapter's own logic under Vitest.
vi.mock("@tauri-apps/plugin-fs", () => import("./testSupport/fakeFs"));
vi.mock("@tauri-apps/api/path", () => import("./testSupport/fakePath"));

const { fakeFs } = await import("./testSupport/fakeFs");
const { FolderAdapter } = await import("./FolderAdapter");
const { runStorageAdapterContract } = await import("./StorageAdapter.contract");

const WidgetSchema = z.object({ name: z.string(), count: z.number() });

beforeEach(() => {
  fakeFs.reset();
});

runStorageAdapterContract(() => new FolderAdapter("plan"));

describe("FolderAdapter — atomic writes", () => {
  it("leaves no temp file behind after a successful write", async () => {
    const adapter = new FolderAdapter("plan");
    const result = await adapter.writeJson("widget.json", WidgetSchema, {
      name: "gizmo",
      count: 1,
    });

    expect(result.ok).toBe(true);
    const leftoverTempFiles = fakeFs.allPaths().filter((path) => path.includes(".tmp-"));
    expect(leftoverTempFiles).toEqual([]);
    expect(fakeFs.fileText("plan/widget.json")).toContain('"gizmo"');
  });

  it("does not touch the existing file if the rename step fails (simulated crash)", async () => {
    const adapter = new FolderAdapter("plan");
    await adapter.writeJson("widget.json", WidgetSchema, { name: "original", count: 1 });

    fakeFs.failNext("rename");
    const result = await adapter.writeJson("widget.json", WidgetSchema, {
      name: "corrupted",
      count: 99,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");

    // The file that was already there must read back exactly as it was.
    const read = await adapter.readJson("widget.json", WidgetSchema);
    expect(read).toEqual({ ok: true, value: { name: "original", count: 1 } });

    // And the temp file from the failed attempt must not be left lying around.
    const leftoverTempFiles = fakeFs.allPaths().filter((path) => path.includes(".tmp-"));
    expect(leftoverTempFiles).toEqual([]);
  });

  it("does not touch the existing file if the write step itself fails", async () => {
    const adapter = new FolderAdapter("plan");
    await adapter.writeJson("widget.json", WidgetSchema, { name: "original", count: 1 });

    fakeFs.failNext("writeTextFile");
    const result = await adapter.writeJson("widget.json", WidgetSchema, {
      name: "corrupted",
      count: 99,
    });

    expect(result.ok).toBe(false);
    const read = await adapter.readJson("widget.json", WidgetSchema);
    expect(read).toEqual({ ok: true, value: { name: "original", count: 1 } });
  });

  it("writes binary data atomically too", async () => {
    const adapter = new FolderAdapter("plan");
    await adapter.writeBinary("photos/a.jpg", new Uint8Array([1, 2, 3]));

    fakeFs.failNext("rename");
    const result = await adapter.writeBinary("photos/a.jpg", new Uint8Array([9, 9, 9]));
    expect(result.ok).toBe(false);

    const read = await adapter.readBinary("photos/a.jpg");
    expect(read).toEqual({ ok: true, value: new Uint8Array([1, 2, 3]) });
  });
});

describe("FolderAdapter — error paths", () => {
  it("wraps an unexpected filesystem error as io-error instead of throwing", async () => {
    const adapter = new FolderAdapter("plan");
    fakeFs.failNext("mkdir", new Error("disk full"));

    const result = await adapter.ensureDir("properties/p1");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("io-error");
      expect(result.error.message).toContain("disk full");
    }
  });

  it("rejects a path that tries to escape the plan folder with '..'", async () => {
    const adapter = new FolderAdapter("plan");
    const result = await adapter.readJson("../../etc/passwd", WidgetSchema);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");
  });

  it("rejects an absolute path", async () => {
    const adapter = new FolderAdapter("plan");
    const result = await adapter.exists("/etc/passwd");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");
  });
});

describe("FolderAdapter — changes to one file land in the order they were made (A-06)", () => {
  it("keeps the later save even when the earlier one is slower", async () => {
    const adapter = new FolderAdapter("plan");
    fakeFs.delayNext("writeTextFile", 20);

    const first = adapter.writeJson("widget.json", WidgetSchema, { name: "first", count: 1 });
    const second = adapter.writeJson("widget.json", WidgetSchema, { name: "second", count: 2 });
    await Promise.all([first, second]);

    expect(fakeFs.fileText("plan/widget.json")).toContain('"second"');
  });

  it("doesn't hold up changes to other files", async () => {
    const adapter = new FolderAdapter("plan");
    fakeFs.delayNext("writeTextFile", 50);

    const slow = adapter.writeJson("slow.json", WidgetSchema, { name: "slow", count: 1 });
    await adapter.writeJson("quick.json", WidgetSchema, { name: "quick", count: 1 });

    expect(fakeFs.fileText("plan/quick.json")).toContain('"quick"');
    expect(fakeFs.fileText("plan/slow.json")).toBeUndefined();
    await slow;
  });
});
