import { describe, expect, it } from "vitest";
import { z } from "zod";
import { InMemoryAdapter } from "./InMemoryAdapter";
import { runStorageAdapterContract } from "./StorageAdapter.contract";

runStorageAdapterContract(() => new InMemoryAdapter());

describe("InMemoryAdapter", () => {
  it("does not share state between separate instances", async () => {
    const schema = z.object({ name: z.string() });
    const a = new InMemoryAdapter();
    const b = new InMemoryAdapter();

    await a.writeJson("thing.json", schema, { name: "in a" });

    expect(await a.exists("thing.json")).toEqual({ ok: true, value: true });
    expect(await b.exists("thing.json")).toEqual({ ok: true, value: false });
  });

  it("rejects a path that tries to escape the root with '..'", async () => {
    const adapter = new InMemoryAdapter();
    const schema = z.object({ name: z.string() });

    const result = await adapter.writeJson("../escape.json", schema, { name: "x" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");
  });
});
