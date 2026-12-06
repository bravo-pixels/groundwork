import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryAdapter } from "@/lib/storage/InMemoryAdapter";
import { checkPlanFolder, usePlanStore } from "./plan";

const PREFIX = "../../e2e/fixtures/sample-plan/";
const SAMPLE = import.meta.glob("../../e2e/fixtures/sample-plan/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

const encode = (text: string) => new TextEncoder().encode(text);

async function samplePlan(): Promise<{ adapter: InMemoryAdapter; propertyPath: string }> {
  const adapter = new InMemoryAdapter();
  let propertyPath = "";
  for (const [path, text] of Object.entries(SAMPLE)) {
    const relative = path.slice(PREFIX.length);
    if (relative.endsWith("/property.json")) propertyPath = relative;
    await adapter.writeBinary(relative, encode(text));
  }
  return { adapter, propertyPath };
}

describe("checkPlanFolder", () => {
  beforeEach(() => usePlanStore.getState().reset());

  it("passes a good plan and names its property", async () => {
    const { adapter } = await samplePlan();
    expect(await checkPlanFolder(adapter)).toEqual({ ok: true, value: { propertyNames: ["Madrone Hollow"] } });
  });

  it("leaves the open plan alone", async () => {
    const { adapter } = await samplePlan();
    await checkPlanFolder(adapter);
    expect(usePlanStore.getState().status).toBe("idle");
    expect(usePlanStore.getState().property).toBeNull();
  });

  it("fails a plan with no properties", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeBinary("groundwork.json", encode('{"schemaVersion":1,"properties":[]}'));
    const result = await checkPlanFolder(adapter);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("no property");
  });

  it("fails when a listed property's file is missing", async () => {
    const { adapter, propertyPath } = await samplePlan();
    await adapter.remove(propertyPath);
    const result = await checkPlanFolder(adapter);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("not-found");
  });

  it("fails on a damaged section file and names it", async () => {
    const { adapter, propertyPath } = await samplePlan();
    const goals = propertyPath.replace("property.json", "goals.json");
    await adapter.writeBinary(goals, encode("{ not json"));
    const result = await checkPlanFolder(adapter);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("goals.json");
  });

  it("fails a plan from a newer schema", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeBinary("groundwork.json", encode('{"schemaVersion":2,"properties":[]}'));
    const result = await checkPlanFolder(adapter);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("schema-validation");
  });
});
