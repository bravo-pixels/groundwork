import { afterEach, describe, expect, it } from "vitest";
import { configureLogForTests, log, type LogLevel } from "./log";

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
});
