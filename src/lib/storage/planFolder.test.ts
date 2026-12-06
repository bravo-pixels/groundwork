import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/plugin-fs", () => import("./testSupport/fakeFs"));
vi.mock("@tauri-apps/api/path", () => import("./testSupport/fakePath"));
vi.mock("@tauri-apps/plugin-dialog", () => import("./testSupport/fakeDialog"));

const { fakeFs } = await import("./testSupport/fakeFs");
const { __setNextOpenResult, __setNextOpenError } = await import("./testSupport/fakeDialog");
const {
  chooseFolder,
  forgetPlanFolder,
  getRememberedPlanFolder,
  getRememberedPlans,
  rememberPlanFolder,
  rememberPlans,
  unusedName,
} = await import("./planFolder");

beforeEach(() => {
  fakeFs.reset();
});

describe("getRememberedPlanFolder / rememberPlanFolder", () => {
  it("returns null before any folder has been chosen", async () => {
    const result = await getRememberedPlanFolder();
    expect(result).toEqual({ ok: true, value: null });
  });

  it("remembers a folder across calls", async () => {
    await rememberPlanFolder("/Users/example/My Land Plan");
    const result = await getRememberedPlanFolder();
    expect(result).toEqual({ ok: true, value: "/Users/example/My Land Plan" });
  });

  it("returns null again after forgetting", async () => {
    await rememberPlanFolder("/Users/example/My Land Plan");
    await forgetPlanFolder();
    const result = await getRememberedPlanFolder();
    expect(result).toEqual({ ok: true, value: null });
  });

  it("surfaces a schema-validation error rather than silently ignoring a corrupt settings file", async () => {
    fakeFs.seedFile("fake-app-config/app-settings.json", JSON.stringify({ planFolderPath: 42 }));

    const result = await getRememberedPlanFolder();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("schema-validation");
  });
});

describe("the list of plans", () => {
  const oak = { path: "/plans/Oak", name: "Oak", restoredOn: null };

  it("is empty before anything is remembered", async () => {
    expect(await getRememberedPlans()).toEqual({ ok: true, value: [] });
  });

  it("is empty for a settings file from before the list existed", async () => {
    fakeFs.seedFile("fake-app-config/app-settings.json", JSON.stringify({ planFolderPath: "/plans/Oak" }));
    expect(await getRememberedPlans()).toEqual({ ok: true, value: [] });
    expect(await getRememberedPlanFolder()).toEqual({ ok: true, value: "/plans/Oak" });
  });

  it("survives remembering a different open plan", async () => {
    await rememberPlans([oak]);
    await rememberPlanFolder("/plans/Oak");
    expect(await getRememberedPlans()).toEqual({ ok: true, value: [oak] });
  });

  it("leaves the open plan alone when the list changes", async () => {
    await rememberPlanFolder("/plans/Oak");
    await rememberPlans([oak]);
    expect(await getRememberedPlanFolder()).toEqual({ ok: true, value: "/plans/Oak" });
  });
});

describe("unusedName", () => {
  it("is the name itself when it's free", async () => {
    expect(await unusedName("plan", async () => false)).toBe("plan");
  });

  it("adds the next free number, before the extension", async () => {
    const taken = new Set(["b.zip", "b 2.zip"]);
    expect(await unusedName("b", async (n) => taken.has(n), ".zip")).toBe("b 3.zip");
  });
});

describe("chooseFolder", () => {
  it("returns the path the user picked", async () => {
    __setNextOpenResult("/Users/example/Chosen Folder");
    const result = await chooseFolder();
    expect(result).toEqual({ ok: true, value: "/Users/example/Chosen Folder" });
  });

  it("returns null, not an error, when the user cancels", async () => {
    __setNextOpenResult(null);
    const result = await chooseFolder();
    expect(result).toEqual({ ok: true, value: null });
  });

  it("wraps a dialog failure as an io-error", async () => {
    __setNextOpenError(new Error("dialog plugin unavailable"));
    const result = await chooseFolder();
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");
  });
});
