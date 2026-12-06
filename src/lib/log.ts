/**
 * The app's logger — the one place allowed to touch `console` (see
 * CLAUDE.md, "No console.log in committed code"; eslint's `no-console`
 * enforces it everywhere else).
 *
 * Deliberately thin: it exists so log output has a consistent shape and a
 * single seam to change later (e.g. writing to a file in the app config
 * directory), not to be a logging framework. Errors still travel as
 * `Result` values — logging one is a side note for developers, never a
 * substitute for surfacing it in the UI.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };

type Sink = (level: LogLevel, message: string, details: unknown[]) => void;

function consoleSink(level: LogLevel, message: string, details: unknown[]): void {
  // eslint-disable-next-line no-console -- this file is the console's only caller
  console[level](`[groundwork] ${message}`, ...details);
}

let minLevel: LogLevel = import.meta.env.DEV ? "debug" : "info";
let sink: Sink = consoleSink;

function emit(level: LogLevel, message: string, details: unknown[]): void {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[minLevel]) return;
  sink(level, message, details);
}

export const log = {
  debug: (message: string, ...details: unknown[]) => emit("debug", message, details),
  info: (message: string, ...details: unknown[]) => emit("info", message, details),
  warn: (message: string, ...details: unknown[]) => emit("warn", message, details),
  error: (message: string, ...details: unknown[]) => emit("error", message, details),
};

/** Test-only: redirect output and/or change the threshold. Returns a function that restores the previous setup. */
export function configureLogForTests(options: { sink?: Sink; minLevel?: LogLevel }): () => void {
  const previous = { sink, minLevel };
  if (options.sink) sink = options.sink;
  if (options.minLevel) minLevel = options.minLevel;
  return () => {
    sink = previous.sink;
    minLevel = previous.minLevel;
  };
}
