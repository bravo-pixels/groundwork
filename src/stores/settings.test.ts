import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/storage/planFolder", () => ({
  chooseFolder: vi.fn(),
  getRememberedPlanFolder: vi.fn(),
  getRememberedPlans: vi.fn(),
  rememberPlanFolder: vi.fn(),
  rememberPlans: vi.fn(),
}));
vi.mock("@/lib/tauri/fsScope", () => ({
  setPlanFolderScope: vi.fn(),
}));

const { chooseFolder, getRememberedPlanFolder, getRememberedPlans, rememberPlanFolder, rememberPlans } = await import(
  "@/lib/storage/planFolder"
);
const { setPlanFolderScope } = await import("@/lib/tauri/fsScope");
const { useSettingsStore } = await import("./settings");

beforeEach(() => {
  vi.mocked(chooseFolder).mockReset();
  vi.mocked(getRememberedPlanFolder).mockReset();
  vi.mocked(rememberPlanFolder).mockReset();
  vi.mocked(getRememberedPlans).mockReset().mockResolvedValue({ ok: true, value: [] });
  vi.mocked(rememberPlans).mockReset().mockResolvedValue({ ok: true, value: undefined });
  vi.mocked(setPlanFolderScope).mockReset().mockResolvedValue({ ok: true, value: undefined });
  useSettingsStore.setState({ status: "loading", planFolderPath: null, previousPlanFolderPath: null, plans: [], error: null });
});

describe("loadRememberedPlanFolder", () => {
  it("sets planFolderPath from a previously remembered folder", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({
      ok: true,
      value: "/Users/example/My Land Plan",
    });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    expect(useSettingsStore.getState()).toMatchObject({
      status: "ready",
      planFolderPath: "/Users/example/My Land Plan",
      error: null,
    });
  });

  it("grants filesystem scope to the remembered folder before opening it", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({
      ok: true,
      value: "/Users/example/My Land Plan",
    });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    expect(setPlanFolderScope).toHaveBeenCalledWith("/Users/example/My Land Plan");
  });

  it("is ready with no folder set when none has been chosen yet", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({ ok: true, value: null });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    expect(useSettingsStore.getState()).toMatchObject({ status: "ready", planFolderPath: null });
    expect(setPlanFolderScope).not.toHaveBeenCalled();
  });

  it("surfaces an error rather than pretending nothing was chosen", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({
      ok: false,
      error: { code: "schema-validation", message: "corrupt settings file" },
    });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    const state = useSettingsStore.getState();
    expect(state.status).toBe("ready");
    expect(state.error?.code).toBe("schema-validation");
  });

  it("does not open the folder if granting scope to it fails", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({
      ok: true,
      value: "/Users/example/My Land Plan",
    });
    vi.mocked(setPlanFolderScope).mockResolvedValue({
      ok: false,
      error: { code: "io-error", message: "scope grant failed" },
    });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    const state = useSettingsStore.getState();
    expect(state.status).toBe("ready");
    expect(state.planFolderPath).toBeNull();
    expect(state.error?.code).toBe("io-error");
  });
});

describe("chooseAndRememberPlanFolder", () => {
  it("remembers the chosen folder and resolves true", async () => {
    vi.mocked(chooseFolder).mockResolvedValue({ ok: true, value: "/Users/example/New Plan" });
    vi.mocked(rememberPlanFolder).mockResolvedValue({ ok: true, value: undefined });

    const result = await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(result).toBe(true);
    expect(useSettingsStore.getState().planFolderPath).toBe("/Users/example/New Plan");
  });

  it("grants scope to the new folder and forbids nothing, so going back works", async () => {
    useSettingsStore.setState({ planFolderPath: "/Users/example/Old Plan" });
    vi.mocked(chooseFolder).mockResolvedValue({ ok: true, value: "/Users/example/New Plan" });
    vi.mocked(rememberPlanFolder).mockResolvedValue({ ok: true, value: undefined });

    await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(setPlanFolderScope).toHaveBeenCalledWith("/Users/example/New Plan");
  });

  it("resolves false without error when the user cancels", async () => {
    vi.mocked(chooseFolder).mockResolvedValue({ ok: true, value: null });

    const result = await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(result).toBe(false);
    expect(useSettingsStore.getState()).toMatchObject({ planFolderPath: null, error: null });
    expect(setPlanFolderScope).not.toHaveBeenCalled();
    expect(rememberPlanFolder).not.toHaveBeenCalled();
  });

  it("resolves false and sets an error when the picker itself fails", async () => {
    vi.mocked(chooseFolder).mockResolvedValue({
      ok: false,
      error: { code: "io-error", message: "dialog plugin unavailable" },
    });

    const result = await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(result).toBe(false);
    expect(useSettingsStore.getState().error?.code).toBe("io-error");
  });

  it("does not remember or update planFolderPath if granting scope fails", async () => {
    vi.mocked(chooseFolder).mockResolvedValue({ ok: true, value: "/Users/example/New Plan" });
    vi.mocked(setPlanFolderScope).mockResolvedValue({
      ok: false,
      error: { code: "io-error", message: "scope grant failed" },
    });

    const result = await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(result).toBe(false);
    expect(useSettingsStore.getState()).toMatchObject({ planFolderPath: null });
    expect(useSettingsStore.getState().error?.code).toBe("io-error");
    expect(rememberPlanFolder).not.toHaveBeenCalled();
  });

  it("does not update planFolderPath if remembering the choice fails", async () => {
    vi.mocked(chooseFolder).mockResolvedValue({ ok: true, value: "/Users/example/New Plan" });
    vi.mocked(rememberPlanFolder).mockResolvedValue({
      ok: false,
      error: { code: "io-error", message: "disk full" },
    });

    const result = await useSettingsStore.getState().chooseAndRememberPlanFolder();

    expect(result).toBe(false);
    expect(useSettingsStore.getState()).toMatchObject({ planFolderPath: null });
    expect(useSettingsStore.getState().error?.code).toBe("io-error");
  });
});

describe("switchPlanFolder", () => {
  beforeEach(() => {
    vi.mocked(rememberPlanFolder).mockResolvedValue({ ok: true, value: undefined });
    useSettingsStore.setState({ status: "ready", planFolderPath: "/old", error: null });
  });

  it("grants the new folder, remembers it and switches", async () => {
    const result = await useSettingsStore.getState().switchPlanFolder("/new");

    expect(result).toEqual({ ok: true });
    expect(setPlanFolderScope).toHaveBeenCalledWith("/new");
    expect(rememberPlanFolder).toHaveBeenCalledWith("/new");
    expect(useSettingsStore.getState().planFolderPath).toBe("/new");
  });

  it("clears the open plan, so it can't render against the new folder", async () => {
    const { usePlanStore } = await import("./plan");
    usePlanStore.setState({ status: "ready" });

    await useSettingsStore.getState().switchPlanFolder("/new");

    expect(usePlanStore.getState().status).toBe("idle");
  });

  it("stays on the current folder and plan if remembering fails", async () => {
    const { usePlanStore } = await import("./plan");
    usePlanStore.setState({ status: "ready" });
    vi.mocked(rememberPlanFolder).mockResolvedValue({
      ok: false,
      error: { code: "io-error", message: "disk full" },
    });

    const result = await useSettingsStore.getState().switchPlanFolder("/new");

    expect(result).toEqual({ ok: false, message: "disk full" });
    expect(useSettingsStore.getState().planFolderPath).toBe("/old");
    expect(usePlanStore.getState().status).toBe("ready");
  });
});

describe("the list of plans", () => {
  const oak = { path: "/plans/Oak", name: "Oak", restoredOn: null };
  const back = { path: "/plans/Back", name: "Back", restoredOn: null };

  it("adds an existing install's open plan on first load", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({ ok: true, value: "/plans/Oak" });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    expect(useSettingsStore.getState().plans).toEqual([{ path: "/plans/Oak", name: "", restoredOn: null }]);
  });

  it("grants every listed plan on load, so each can be switched to", async () => {
    vi.mocked(getRememberedPlanFolder).mockResolvedValue({ ok: true, value: oak.path });
    vi.mocked(getRememberedPlans).mockResolvedValue({ ok: true, value: [oak, back] });

    await useSettingsStore.getState().loadRememberedPlanFolder();

    expect(setPlanFolderScope).toHaveBeenCalledWith(back.path);
  });

  it("remembers which plan was open before a switch", async () => {
    vi.mocked(rememberPlanFolder).mockResolvedValue({ ok: true, value: undefined });
    useSettingsStore.setState({ planFolderPath: oak.path, plans: [oak, back] });

    await useSettingsStore.getState().switchPlanFolder(back.path);

    expect(useSettingsStore.getState().previousPlanFolderPath).toBe(oak.path);
  });

  it("saves additions and removals", async () => {
    await useSettingsStore.getState().addToPlans(oak);
    expect(rememberPlans).toHaveBeenLastCalledWith([oak]);

    await useSettingsStore.getState().removeFromPlans(oak.path);
    expect(rememberPlans).toHaveBeenLastCalledWith([]);
    expect(useSettingsStore.getState().plans).toEqual([]);
  });

  it("keeps the list as it was if saving fails", async () => {
    useSettingsStore.setState({ plans: [oak] });
    vi.mocked(rememberPlans).mockResolvedValue({ ok: false, error: { code: "io-error", message: "disk full" } });

    expect(await useSettingsStore.getState().removeFromPlans(oak.path)).toEqual({ ok: false, message: "disk full" });
    expect(useSettingsStore.getState().plans).toEqual([oak]);
  });

  it("copies the open plan's name into the list when the plan changes", async () => {
    const { usePlanStore } = await import("./plan");
    useSettingsStore.setState({ planFolderPath: oak.path, plans: [{ ...oak, name: "" }] });

    usePlanStore.setState({ status: "ready", property: { name: "Oak Ridge" } as never });
    await vi.waitFor(() => expect(useSettingsStore.getState().plans[0]?.name).toBe("Oak Ridge"));

    usePlanStore.getState().reset();
  });
});
