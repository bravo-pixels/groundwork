import { beforeEach, describe, expect, it, vi } from "vitest";

const checkForUpdate = vi.fn();
vi.mock("@/lib/tauri/updater", () => ({ CAN_CHECK_FOR_UPDATES: true, checkForUpdate: () => checkForUpdate() as unknown }));

const { readChecksOnOpen, useUpdatesStore } = await import("./updates");

beforeEach(() => {
  checkForUpdate.mockReset();
  useUpdatesStore.setState({ checksOnOpen: true, status: "idle", update: null, percent: null, error: null });
});

describe("checking when the app opens", () => {
  it("is on unless turned off", () => {
    expect(readChecksOnOpen(null)).toBe(true);
    expect(readChecksOnOpen("off")).toBe(false);
  });

  it("contacts no one when it's off", async () => {
    useUpdatesStore.getState().setChecksOnOpen(false);
    await useUpdatesStore.getState().checkOnOpen();
    expect(checkForUpdate).not.toHaveBeenCalled();
  });

  it("stays quiet when it fails", async () => {
    checkForUpdate.mockResolvedValue({ ok: false, message: "offline" });
    await useUpdatesStore.getState().checkOnOpen();
    expect(useUpdatesStore.getState()).toMatchObject({ status: "idle", error: null });
  });
});

describe("check", () => {
  it("says when this is the newest", async () => {
    checkForUpdate.mockResolvedValue({ ok: true, value: null });
    await useUpdatesStore.getState().check();
    expect(useUpdatesStore.getState().status).toBe("current");
  });

  it("reports a failure", async () => {
    checkForUpdate.mockResolvedValue({ ok: false, message: "offline" });
    await useUpdatesStore.getState().check();
    expect(useUpdatesStore.getState()).toMatchObject({ status: "error", error: "offline" });
  });
});

describe("install", () => {
  it("offers the update again if installing fails", async () => {
    const install = vi.fn().mockResolvedValue({ ok: false, message: "bad signature" });
    checkForUpdate.mockResolvedValue({ ok: true, value: { version: "2.0.0", install } });
    await useUpdatesStore.getState().check();
    await useUpdatesStore.getState().install();
    expect(useUpdatesStore.getState()).toMatchObject({ status: "available", error: "bad signature" });
  });

  it("does nothing for a version installed by hand", async () => {
    checkForUpdate.mockResolvedValue({ ok: true, value: { version: "2.0.0", install: null } });
    await useUpdatesStore.getState().check();
    await useUpdatesStore.getState().install();
    expect(useUpdatesStore.getState().status).toBe("available");
  });
});
