/**
 * The app's logger — the one place allowed to touch `console` (see
 * CLAUDE.md, "No console.log in committed code"; eslint's `no-console`
 * enforces it everywhere else).
 *
 * Deliberately thin. In the desktop app it also writes the problem log, a
 * short plain-text file on this computer (docs/logging.md): `startLogFile`
 * adds that once at start-up. Every line passes through `formatLine`, which
 * keeps plan content and file locations out. Errors still travel as `Result`
 * values — logging one is a record for a problem report, never a substitute
 * for surfacing it in the UI.
 */

import { formatLine, NO_CONTEXT, type RedactContext } from "./logLine";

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

/** What the file needs: somewhere to add lines. `prepare` runs once, first. */
export interface LogFileWriter {
  prepare: () => Promise<boolean>;
  append: (text: string) => Promise<boolean>;
}

/** The file never gets `debug` (Decision 3). */
const FILE_LEVEL: LogLevel = "info";

/** Lines logged before the file is ready are held, up to this many. */
const MAX_WAITING = 200;

let context: RedactContext = NO_CONTEXT;

/** The plan folders and home folder the log leaves out. Called again whenever the list of plans changes. */
export function setLogContext(next: Partial<RedactContext>): void {
  context = { ...context, ...next };
}

/**
 * Adds the problem log to the console: `header` is written first, then every
 * line at `info` and above, one at a time so two can't interleave. If the
 * file can't be written, the app carries on with the console alone.
 */
export function startLogFile(writer: LogFileWriter, header: string, now: () => Date = () => new Date()): Promise<void> {
  // Held as they came, and made into lines once the file is ready, so they're
  // made safe with the folders it knows by then.
  const waiting: { date: Date; level: LogLevel; message: string; details: unknown[] }[] = [];
  let ready = false;
  let broken = false;
  let queue: Promise<unknown> = Promise.resolve();

  function write(text: string) {
    queue = queue.then(async () => {
      if (broken) return;
      if (!(await writer.append(text))) broken = true;
    });
  }

  const previous = sink;
  sink = (level, message, details) => {
    previous(level, message, details);
    if (LEVEL_ORDER[level] < LEVEL_ORDER[FILE_LEVEL]) return;
    if (ready) write(`${formatLine(now(), level, message, details, context)}\n`);
    else if (waiting.length < MAX_WAITING) waiting.push({ date: now(), level, message, details });
  };

  return writer.prepare().then((prepared) => {
    if (!prepared) {
      broken = true;
      return;
    }
    ready = true;
    const lines = [
      formatLine(now(), "info", header, [], context),
      ...waiting.map((entry) => formatLine(entry.date, entry.level, entry.message, entry.details, context)),
    ];
    write(`${lines.join("\n")}\n`);
    return queue.then(() => undefined);
  });
}

/** Test-only: redirect output and/or change the threshold. Returns a function that restores the previous setup. */
export function configureLogForTests(options: { sink?: Sink; minLevel?: LogLevel }): () => void {
  const previous = { sink, minLevel, context };
  if (options.sink) sink = options.sink;
  if (options.minLevel) minLevel = options.minLevel;
  return () => {
    sink = previous.sink;
    minLevel = previous.minLevel;
    context = previous.context;
  };
}
