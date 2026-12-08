import { describe, expect, it } from "vitest";
import { z } from "zod";
import { schemaError, ioError } from "@/lib/storage/errors";
import { describeDetail, formatLine, logTime, redact, safePlanPath, type RedactContext } from "./logLine";

const mac: RedactContext = {
  planFolders: ["/Users/pat/Documents/Smith Ranch plan"],
  home: "/Users/pat",
};
const windows: RedactContext = {
  planFolders: ["C:\\Users\\Pat Smith\\OneDrive\\Smith Ranch plan"],
  home: "C:\\Users\\Pat Smith",
};
const linux: RedactContext = {
  planFolders: ["/home/pat/Smith Ranch plan"],
  home: "/home/pat",
};

describe("safePlanPath", () => {
  it("keeps the plan's fixed file names", () => {
    expect(safePlanPath("properties/0d1c/goals.json")).toBe("properties/0d1c/goals.json");
    expect(safePlanPath("properties/0d1c/assessments/forests.json")).toBe("properties/0d1c/assessments/forests.json");
  });

  it("cuts photo and attachment names to their short id", () => {
    expect(safePlanPath("properties/0d1c/photos/2026-05-01 Smith barn a1b2.jpg")).toBe("properties/0d1c/photos/…a1b2.jpg");
    expect(safePlanPath("properties/0d1c/attachments/2026-02 Deed for Smith Ranch 9f3e.pdf")).toBe(
      "properties/0d1c/attachments/…9f3e.pdf",
    );
    expect(safePlanPath("properties\\0d1c\\photos\\Smith barn a1b2.json")).toBe("properties/0d1c/photos/…a1b2.json");
  });
});

describe("redact", () => {
  it("replaces the plan folder on each system", () => {
    expect(redact("failed to open file at path: /Users/pat/Documents/Smith Ranch plan/groundwork.json with error: denied", mac)).toBe(
      "failed to open file at path: <plan folder>/groundwork.json with error: denied",
    );
    expect(redact("at C:\\Users\\Pat Smith\\OneDrive\\Smith Ranch plan\\properties\\0d1c\\goals.json (os error 5)", windows)).toBe(
      "at <plan folder>/properties/0d1c/goals.json (os error 5)",
    );
    expect(redact('"/home/pat/Smith Ranch plan/properties/0d1c/photos/Smith barn a1b2.jpg"', linux)).toBe(
      '"<plan folder>/properties/0d1c/photos/…a1b2.jpg"',
    );
    expect(redact("opened /home/pat/Smith Ranch plan", linux)).toBe("opened <plan folder>");
  });

  it("keeps only the extension of any other path", () => {
    expect(redact("Couldn't write /Users/pat/Desktop/Smith Ranch backup.zip: disk full", mac)).toBe(
      "Couldn't write <a .zip elsewhere>: disk full",
    );
    expect(redact("Couldn't read C:\\Users\\Pat Smith\\Downloads\\Smith deed.PDF", windows)).toBe(
      "Couldn't read <a .pdf elsewhere>",
    );
    expect(redact("into /media/pat/USB stick/Smith plans", linux)).toBe("into <a folder elsewhere>");
    expect(redact("from \\\\nas\\share\\Smith Ranch\\plan.zip")).toBe("from <a .zip elsewhere>");
  });

  it("catches paths under an unusual home folder", () => {
    expect(redact("at /srv/data/pat/notes.txt", { planFolders: [], home: "/srv/data/pat" })).toBe("at <a .txt elsewhere>");
    expect(redact("at ~/Smith/plan.zip")).toBe("at <a .zip elsewhere>");
  });

  it("doesn't read a home folder inside a longer name", () => {
    expect(redact("at /Users/patricia/x.zip", mac)).toBe("at <a .zip elsewhere>");
  });

  it("keeps only a link's site", () => {
    expect(redact("Couldn't open https://docs.example.com/private/smith-ranch?token=abc")).toBe(
      "Couldn't open https://docs.example.com/…",
    );
    expect(redact("Couldn't open http://pat:secret@nas.local/plans")).toBe("Couldn't open http://nas.local/…");
  });

  it("leaves ordinary words and relative paths alone", () => {
    expect(redact("Couldn't save goals: io-error in properties/0d1c/goals.json")).toBe(
      "Couldn't save goals: io-error in properties/0d1c/goals.json",
    );
    expect(redact("and/or 1/2 acre, a / b")).toBe("and/or 1/2 acre, a / b");
  });
});

describe("describeDetail", () => {
  it("describes a storage error by code, file and cause, not by its message", () => {
    const error = ioError(
      "properties/0d1c/photos/Smith barn a1b2.jpg",
      new Error("failed to open file at path: /Users/pat/Documents/Smith Ranch plan/x with error: Permission denied (os error 13)"),
    );
    expect(describeDetail(error, mac)).toBe(
      "io-error in properties/0d1c/photos/…a1b2.jpg (failed to open file at path: <plan folder>/x with error: Permission denied (os error 13))",
    );
  });

  it("describes a schema error by where and what kind, never the value", () => {
    const parsed = z.object({ status: z.enum(["planned", "done"]), title: z.string() }).safeParse({ status: "Call Mrs Smith", title: 4 });
    if (parsed.success) throw new Error("expected a failure");
    const text = describeDetail(schemaError("properties/0d1c/actions.json", parsed.error));
    expect(text).toBe("schema-validation in properties/0d1c/actions.json (invalid data (status: invalid_value; title: invalid_type))");
    expect(text).not.toContain("Smith");
  });

  it("caps a long list of schema issues", () => {
    const issues = Array.from({ length: 8 }, (_, i) => ({ path: ["items", i], code: "invalid_type" }));
    expect(describeDetail({ issues })).toBe(
      "invalid data (items.0: invalid_type; items.1: invalid_type; items.2: invalid_type; items.3: invalid_type; items.4: invalid_type; and 3 more)",
    );
  });

  it("never writes out other objects, which may hold plan data", () => {
    expect(describeDetail({ name: "Smith Ranch" })).toBe("an object");
    expect(describeDetail(["Smith"])).toBe("a list");
  });

  it("makes errors and strings safe", () => {
    expect(describeDetail(new Error("no such file /Users/pat/x.json"), mac)).toBe("no such file <a .json elsewhere>");
    expect(describeDetail("see /home/pat/a.txt", linux)).toBe("see <a .txt elsewhere>");
    expect(describeDetail(404)).toBe("404");
  });
});

describe("formatLine", () => {
  it("writes time, level and the safe text on one line", () => {
    const date = new Date(2026, 11, 7, 14, 3, 12);
    const line = formatLine(date, "error", "Couldn't save goals.", [ioError("properties/0d1c/goals.json", new Error("disk\nfull"))]);
    expect(line).toBe(`${logTime(date)}  ERROR  Couldn't save goals. — io-error in properties/0d1c/goals.json (disk full)`);
    expect(line.startsWith("2026-12-07 14:03:12 ")).toBe(true);
    expect(line).toMatch(/^\S+ \S+ [+-]\d\d:\d\d {2}ERROR {2}/);
  });
});
