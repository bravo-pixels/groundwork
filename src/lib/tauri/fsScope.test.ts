import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(),
}));

const { invoke } = await import("@tauri-apps/api/core");
const { setPlanFolderScope } = await import("./fsScope");

beforeEach(() => {
  vi.mocked(invoke).mockReset();
});

describe("setPlanFolderScope", () => {
  it("invokes the Rust command with the folder", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);

    const result = await setPlanFolderScope("/Users/example/New Plan");

    expect(result).toEqual({ ok: true, value: undefined });
    expect(invoke).toHaveBeenCalledWith("set_plan_folder_scope", { newPath: "/Users/example/New Plan" });
  });

  it("wraps a Rust-side failure as an io-error instead of throwing", async () => {
    vi.mocked(invoke).mockRejectedValue("could not access path");

    const result = await setPlanFolderScope("/Users/example/New Plan");

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("io-error");
  });
});
