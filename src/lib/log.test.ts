import { afterEach, describe, expect, it } from "vitest";
import { configureLogForTests, log, setLogContext, startLogFile, type LogFileWriter, type LogLevel } from "./log";

describe("log", () => {
  let restore: () => void = () => {};
  afterEach(() => restore());

  function capture(minLevel: LogLevel) {
    const lines: { level: LogLevel; message: string; details: unknown[] }[] = [];
    restore = configureLogForTests({
      minLevel,
      sink: (level, message, details) => lines.push({ level, message, details }),
    });
    return lines;
  }

  it("passes the level, message, and details through to the sink", () => {
    const lines = capture("debug");
    const cause = new Error("disk full");
    log.error("Could not save vision", cause);
    expect(lines).toEqual([{ level: "error", message: "Could not save vision", details: [cause] }]);
  });

  it("drops messages below the minimum level", () => {
    const lines = capture("warn");
    log.debug("noisy");
    log.info("chatty");
    log.warn("worth knowing");
    log.error("broken");
    expect(lines.map((l) => l.level)).toEqual(["warn", "error"]);
  });

  it("restores the previous sink and level", () => {
    const outer = capture("debug");
    const inner: string[] = [];
    const restoreInner = configureLogForTests({ minLevel: "error", sink: (_l, m) => inner.push(m) });
    log.info("to inner, but filtered");
    restoreInner();
    log.info("back to outer");
    expect(inner).toEqual([]);
    expect(outer.map((l) => l.message)).toEqual(["back to outer"]);
  });

  describe("the problem log file", () => {
    const at = new Date(2026, 11, 7, 9, 30, 0);

    function fakeFile(options: { prepares?: boolean; appends?: boolean } = {}) {
      const written: string[] = [];
      const writer: LogFileWriter = {
        prepare: () => Promise.resolve(options.prepares ?? true),
        append: (text) => {
          written.push(text);
          return Promise.resolve(options.appends ?? true);
        },
      };
      return { writer, text: () => written.join("") };
    }

    async function settle() {
      for (let i = 0; i < 5; i++) await Promise.resolve();
    }

    it("writes the header, then lines logged before it was ready, then later ones", async () => {
      capture("debug");
      const file = fakeFile();
      const started = startLogFile(file.writer, "Groundwork 1.4.0 opened", () => at);
      log.error("Early problem");
      await started;
      log.warn("Later problem");
      await settle();
      const lines = file.text().trimEnd().split("\n");
      expect(lines).toHaveLength(3);
      expect(lines[0]).toMatch(/INFO {3}Groundwork 1\.4\.0 opened$/);
      expect(lines[1]).toMatch(/ERROR {2}Early problem$/);
      expect(lines[2]).toMatch(/WARN {3}Later problem$/);
    });

    it("never writes debug lines to the file, though the console still gets them", async () => {
      const consoleLines = capture("debug");
      const file = fakeFile();
      await startLogFile(file.writer, "opened", () => at);
      log.debug("noisy");
      log.info("worth keeping");
      await settle();
      expect(consoleLines.map((l) => l.message)).toEqual(["noisy", "worth keeping"]);
      expect(file.text()).not.toContain("noisy");
      expect(file.text()).toContain("worth keeping");
    });

    it("leaves out the plan folder and home folder it's told about", async () => {
      capture("debug");
      const file = fakeFile();
      setLogContext({ planFolders: ["/Users/pat/Smith Ranch plan"], home: "/Users/pat" });
      await startLogFile(file.writer, "opened", () => at);
      log.error("Couldn't save.", new Error("no access to /Users/pat/Smith Ranch plan/goals.json"));
      await settle();
      expect(file.text()).toContain("no access to <plan folder>/goals.json");
      expect(file.text()).not.toContain("Smith");
    });

    it("carries on with the console alone when the file can't be written", async () => {
      const consoleLines = capture("debug");
      const file = fakeFile({ appends: false });
      await startLogFile(file.writer, "opened", () => at);
      log.error("one");
      log.error("two");
      await settle();
      expect(file.text().split("\n").filter(Boolean)).toHaveLength(1);
      expect(consoleLines.map((l) => l.message)).toEqual(["one", "two"]);
    });

    it("writes nothing when the folder can't be made", async () => {
      capture("debug");
      const file = fakeFile({ prepares: false });
      await startLogFile(file.writer, "opened", () => at);
      log.error("lost");
      await settle();
      expect(file.text()).toBe("");
    });
  });
});
