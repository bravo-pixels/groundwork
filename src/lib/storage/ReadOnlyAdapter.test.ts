import { describe, expect, it } from "vitest";
import { z } from "zod";
import { InMemoryAdapter } from "./InMemoryAdapter";
import { ReadOnlyAdapter } from "./ReadOnlyAdapter";

const Schema = z.object({ name: z.string() });

describe("ReadOnlyAdapter", () => {
  it("reads through, and refuses every change without touching the files", async () => {
    const inner = new InMemoryAdapter();
    await inner.writeJson("a.json", Schema, { name: "kept" });
    const adapter = new ReadOnlyAdapter(inner, "Update Groundwork to make changes.");

    expect(await adapter.readJson("a.json", Schema)).toEqual({ ok: true, value: { name: "kept" } });

    const written = await adapter.writeJson("a.json");
    expect(written).toMatchObject({ ok: false, error: { message: "Update Groundwork to make changes.", path: "a.json" } });
    expect((await adapter.remove("a.json")).ok).toBe(false);
    expect((await adapter.writeBinary("b.png")).ok).toBe(false);
    expect((await adapter.ensureDir("photos")).ok).toBe(false);

    expect(await inner.readJson("a.json", Schema)).toEqual({ ok: true, value: { name: "kept" } });
    expect(await inner.exists("b.png")).toEqual({ ok: true, value: false });
  });
});
