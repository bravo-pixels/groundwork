import { beforeEach, describe, expect, it, vi } from "vitest";

const gone = new Set<string>();
const inBackups = new Set<string>();

vi.mock("@/lib/storage/FolderAdapter", () => ({
  FolderAdapter: class {
    constructor(private readonly root: string) {}
    async exists(path: string) {
      return { ok: true, value: path === "." ? !gone.has(this.root) : inBackups.has(path) };
    }
  },
}));
vi.mock("@tauri-apps/api/path", () => ({
  appConfigDir: async () => "/config",
  join: async (...parts: string[]) => parts.join("/"),
}));
vi.mock("@/lib/tauri/zipFolder", () => ({ zipFolder: vi.fn() }));

const { zipFolder } = await import("@/lib/tauri/zipFolder");
const { backupAllPlans } = await import("./backupAll");

const oak = { path: "/plans/Oak", name: "Oak", restoredOn: null };
const back = { path: "/plans/Back", name: "Back", restoredOn: null };

function today(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

beforeEach(() => {
  gone.clear();
  inBackups.clear();
  vi.mocked(zipFolder).mockReset().mockImplementation(async (_source, dest) => {
    inBackups.add(dest.split("/").pop()!);
    return { ok: true, value: 3 };
  });
});

describe("backupAllPlans", () => {
  it("saves one zip per plan", async () => {
    const result = await backupAllPlans([oak, back], "/backups", () => undefined);

    expect(result).toEqual({
      saved: [`Groundwork backup ${today()} Oak.zip`, `Groundwork backup ${today()} Back.zip`],
      notFound: [],
      failed: [],
    });
    expect(zipFolder).toHaveBeenCalledWith("/plans/Oak", `/backups/Groundwork backup ${today()} Oak.zip`);
    expect(zipFolder).toHaveBeenCalledWith("/plans/Back", `/backups/Groundwork backup ${today()} Back.zip`);
  });

  it("never overwrites a backup already there", async () => {
    inBackups.add(`Groundwork backup ${today()} Oak.zip`);

    await backupAllPlans([oak], "/backups", () => undefined);

    expect(zipFolder).toHaveBeenCalledWith("/plans/Oak", `/backups/Groundwork backup ${today()} Oak 2.zip`);
  });

  it("gives two plans with the same name separate zips", async () => {
    await backupAllPlans([oak, { ...oak, path: "/restored/Oak", restoredOn: "2026-11-10" }], "/backups", () => undefined);

    expect(zipFolder).toHaveBeenCalledWith("/restored/Oak", `/backups/Groundwork backup ${today()} Oak 2.zip`);
  });

  it("skips and reports a plan that can't be found", async () => {
    gone.add(back.path);

    const result = await backupAllPlans([oak, back], "/backups", () => undefined);

    expect(result).toEqual({ saved: [`Groundwork backup ${today()} Oak.zip`], notFound: ["Back"], failed: [] });
    expect(zipFolder).toHaveBeenCalledTimes(1);
  });

  it("carries on past a plan that fails, and reports it", async () => {
    vi.mocked(zipFolder).mockResolvedValueOnce({ ok: false, message: "disk full" });

    const result = await backupAllPlans([oak, back], "/backups", () => undefined);

    expect(result).toEqual({
      saved: [`Groundwork backup ${today()} Back.zip`],
      notFound: [],
      failed: [{ label: "Oak", message: "disk full" }],
    });
  });

  it("reports progress", async () => {
    const onProgress = vi.fn();
    await backupAllPlans([oak, back], "/backups", onProgress);
    expect(onProgress.mock.calls).toEqual([
      [1, 2],
      [2, 2],
    ]);
  });
});
