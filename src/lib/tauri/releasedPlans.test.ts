import { beforeEach, describe, expect, it } from "vitest";
import { beforeAndAfter } from "@/features/actions/monitoring";
import { InMemoryAdapter } from "@/lib/storage/InMemoryAdapter";
import { isNewerVersion } from "@/lib/version";
import { usePlanStore } from "@/stores/plan";

/**
 * Each release saves the sample plan as it was then, in
 * `e2e/fixtures/released/v<version>/` (docs/releasing.md). The current code
 * must still open every one — the stand-in for data a real user saved with
 * that release. A failure here means a change isn't additive and needs a
 * migration first. A plan in an older shape opens with its migrations
 * pending, and once they're applied opens with none (docs/migrations.md).
 */

const PREFIX = "../../../e2e/fixtures/released/";
const JSON_FILES = import.meta.glob("../../../e2e/fixtures/released/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

/** Snapshot files by release: { "v0.2.0": { "groundwork.json": "…", … } }. */
const RELEASES: Record<string, Record<string, string>> = {};
for (const [path, text] of Object.entries(JSON_FILES)) {
  const [version, ...rest] = path.slice(PREFIX.length).split("/");
  (RELEASES[version!] ??= {})[rest.join("/")] = text;
}

describe("plans saved by earlier releases", () => {
  beforeEach(() => usePlanStore.getState().reset());

  it("are named by version", () => {
    for (const version of Object.keys(RELEASES)) expect(version).toMatch(/^v\d+\.\d+\.\d+$/);
  });

  it.each(Object.keys(RELEASES).sort())("still open: %s", async (version) => {
    const adapter = new InMemoryAdapter();
    for (const [path, text] of Object.entries(RELEASES[version]!)) {
      await adapter.writeBinary(path, new TextEncoder().encode(text));
    }
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().error).toBeNull();
    expect(usePlanStore.getState().status).toBe("ready");
    // A photo whose details a later version can't read would quietly drop out of the plan.
    expect(usePlanStore.getState().photos?.unreadable).toEqual([]);

    // Every release with goals (from v0.3.0) until categories were dropped (v1.1.3) saved some.
    const pending = usePlanStore.getState().pendingMigrations.map((item) => item.migrationId);
    const hasGoals = Object.keys(RELEASES[version]!).some((path) => path.endsWith("/goals.json"));
    if (hasGoals && isNewerVersion("1.1.3", version.slice(1))) expect(pending).toContain("2026-12-goal-categories");
    // And every release with actions saved which were priority actions.
    const hasActions = Object.keys(RELEASES[version]!).some((path) => path.endsWith("/actions.json"));
    if (hasActions && isNewerVersion("1.1.3", version.slice(1))) expect(pending).toContain("2026-12-action-priority");
    const actionCount = usePlanStore.getState().actions?.actions.length;
    // Where a record had an actual start date, it becomes the action's start date.
    const rawActions = Object.entries(RELEASES[version]!).find(([path]) => path.endsWith("/actions.json"))?.[1];
    const expectedStarts = Object.fromEntries(
      ((rawActions ? JSON.parse(rawActions) : { actions: [] }) as { actions: { id: string; startDate: unknown; completion?: { startDate?: unknown } }[] }).actions.map(
        (action) => [action.id, action.completion?.startDate ?? action.startDate],
      ),
    );
    const goalCount = usePlanStore.getState().goals?.goals.length;
    // Every release with photos saved a Before / After mark on each; an action's pair becomes a photo point.
    const hasPhotos = Object.keys(RELEASES[version]!).some((path) => /\/photos\/[^/]+\.json$/.test(path));
    if (hasPhotos && isNewerVersion("1.1.3", version.slice(1))) expect(pending).toContain("2026-12-action-photo-points");
    const photoCount = usePlanStore.getState().photos?.photos.length;
    const actionsWithPhotos = (usePlanStore.getState().actions?.actions ?? [])
      .filter((action) => usePlanStore.getState().photos?.photos.some((photo) => photo.places.includes(`action:${action.id}`)))
      .map((action) => action.id);

    expect(await usePlanStore.getState().applyMigrations(adapter)).toEqual({ ok: true });
    expect(usePlanStore.getState().status).toBe("ready");
    expect(usePlanStore.getState().pendingMigrations).toEqual([]);
    expect(usePlanStore.getState().goals?.goals.length).toBe(goalCount);
    expect(usePlanStore.getState().actions?.actions.length).toBe(actionCount);
    for (const action of usePlanStore.getState().actions?.actions ?? []) expect(action.startDate).toEqual(expectedStarts[action.id]);
    expect(usePlanStore.getState().photos?.photos.length).toBe(photoCount);
    for (const id of actionsWithPhotos) {
      const action = usePlanStore.getState().actions!.actions.find((a) => a.id === id)!;
      const pair = beforeAndAfter(action, usePlanStore.getState().photoPoints!.points, usePlanStore.getState().photos!.photos);
      expect(pair.before, `${id} keeps a before photo`).not.toBeNull();
    }
    for (const [path, text] of Object.entries(await readAll(adapter, Object.keys(RELEASES[version]!)))) {
      if (path.endsWith("/goals.json")) expect(text).not.toContain('"categories"');
      if (path.endsWith("/actions.json")) expect(text).not.toContain('"priority"');
      if (/\/photos\/[^/]+\.json$/.test(path)) expect(text).not.toContain('"role"');
    }
  });
});

async function readAll(adapter: InMemoryAdapter, paths: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const path of paths) {
    const read = await adapter.readBinary(path);
    if (read.ok) out[path] = new TextDecoder().decode(read.value);
  }
  return out;
}
