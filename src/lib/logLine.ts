/**
 * How a log entry becomes one line of the problem log, and what it keeps out
 * (docs/logging.md, "What it never contains"). Pure functions, so the rules
 * can be tested on every system's path shapes from any computer.
 *
 * The rule: what kind of thing went wrong and where in the app, never what the
 * landowner wrote and never where their files are.
 */

export interface RedactContext {
  /** Absolute paths of the plan folders on this computer; each becomes `<plan folder>`. */
  planFolders: readonly string[];
  /** The home folder, so a path under it is caught even where the patterns below would miss it. */
  home: string | null;
}

export const NO_CONTEXT: RedactContext = { planFolders: [], home: null };

/** Where a path in running text ends: a quote, a bracket, the end, or the words errors put after one. */
const PATH_END = String.raw`(?=["'<>|\n\r\)\]]|,\s|: |\s+with error|\s+\(os error|\s*$)`;

/** The start of an absolute path: `~/`, a drive letter, a network share, or a `/` after a space, quote or the start. */
const PATH_START = String.raw`(?:~[\\/]|[A-Za-z]:[\\/]|\\\\[^\\\s]+\\|(?<=^|[\s"'(=])/(?=[^\s/]))`;

const ANY_PATH = new RegExp(`${PATH_START}[^"'<>|\\n\\r]*?${PATH_END}`, "g");

const URL_PATTERN = /\b(https?):\/\/([^/\s"'<>)]+)[^\s"'<>)]*/g;

/** Kept as they are: the folders a plan's photos and attachments live in, whose file names come from captions and titles. */
const NAMED_FILE_FOLDERS = new Set(["photos", "attachments"]);

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** "a1b2.jpg" from "2026-05-01 North gate a1b2.jpg": the short id and extension, without the words before them. */
function shortName(name: string): string {
  const id = /([^\s.]+)(\.[^.\s]+)$/.exec(name);
  return id ? `…${id[1]}${id[2]}` : "…";
}

/**
 * A path inside the plan folder, `/`- or `\`-separated: fixed file names are
 * kept (`goals.json`, `assessments/forests.json`), a photo's or attachment's
 * name is cut to its short id (`photos/…a1b2.jpg`).
 */
export function safePlanPath(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts
    .map((part, i) => (i > 0 && NAMED_FILE_FOLDERS.has(parts[i - 1]!) ? shortName(part) : part))
    .join("/");
}

/** `<a .zip elsewhere>` for a path outside the plan folder: only its extension is kept. */
function elsewhere(path: string): string {
  const last = path.split(/[\\/]/).filter(Boolean).pop() ?? "";
  const extension = /\.([A-Za-z0-9]{1,8})$/.exec(last);
  return extension ? `<a .${extension[1]!.toLowerCase()} elsewhere>` : "<a folder elsewhere>";
}

/** Both spellings of a folder, `/` and `\`, without a trailing separator. */
function spellings(folder: string): string[] {
  const trimmed = folder.replace(/[\\/]+$/, "");
  if (!trimmed) return [];
  return [...new Set([trimmed, trimmed.replace(/\//g, "\\"), trimmed.replace(/\\/g, "/")])];
}

/** Text with every path and link made safe to keep (see the file comment). */
export function redact(text: string, context: RedactContext = NO_CONTEXT): string {
  // Links first, set aside, so the path patterns below don't read their paths.
  const links: string[] = [];
  let out = text.replace(URL_PATTERN, (_whole, scheme: string, host: string) => {
    links.push(`${scheme}://${host.replace(/^[^@]*@/, "")}/…`);
    return `\uE000${links.length - 1}\uE000`;
  });

  // Plan folders, longest first, so one inside another is matched whole.
  const folders = context.planFolders.flatMap(spellings).sort((a, b) => b.length - a.length);
  for (const folder of folders) {
    const inside = new RegExp(`${escape(folder)}(?:[\\\\/]([^"'<>|\\n\\r]*?))?${PATH_END}`, "g");
    out = out.replace(inside, (_whole, rest: string | undefined) =>
      rest ? `<plan folder>/${safePlanPath(rest)}` : "<plan folder>",
    );
  }

  // The home folder, wherever it is, so the patterns below see it as `~`.
  for (const home of context.home ? spellings(context.home) : []) {
    out = out.replace(new RegExp(`${escape(home)}(?![^\\\\/\\s"'])`, "g"), "~");
  }

  out = out.replace(ANY_PATH, (path) => elsewhere(path));
  return out.replace(/\uE000(\d+)\uE000/g, (_whole, i: string) => links[Number(i)]!);
}

interface ZodLikeIssue {
  path: readonly PropertyKey[];
  code: string;
}

function zodIssues(value: unknown): ZodLikeIssue[] | null {
  if (typeof value !== "object" || value === null || !("issues" in value)) return null;
  const issues = (value as { issues: unknown }).issues;
  return Array.isArray(issues) ? (issues as ZodLikeIssue[]) : null;
}

const MAX_ISSUES = 5;

/** A Zod error as where and what kind, never its message, which can quote the value it rejected. */
function describeIssues(issues: ZodLikeIssue[]): string {
  const shown = issues
    .slice(0, MAX_ISSUES)
    .map((issue) => `${issue.path.map(String).join(".") || "(top)"}: ${String(issue.code)}`);
  if (issues.length > MAX_ISSUES) shown.push(`and ${issues.length - MAX_ISSUES} more`);
  return shown.join("; ");
}

function isStorageErrorLike(value: object): value is { code: string; path?: unknown; cause?: unknown } {
  return "code" in value && typeof (value as { code: unknown }).code === "string" && "message" in value;
}

/**
 * One detail passed to `log.*`, as safe text. A storage error is described by
 * its code, file and cause, never its message (that can quote plan content);
 * an `Error` by its own message, made safe; any other object only by its kind,
 * since it may hold plan data.
 */
export function describeDetail(detail: unknown, context: RedactContext = NO_CONTEXT): string {
  if (detail === null || detail === undefined) return String(detail);
  if (typeof detail === "string") return redact(detail, context);
  if (typeof detail === "number" || typeof detail === "boolean") return String(detail);
  if (typeof detail !== "object") return typeof detail;

  const issues = zodIssues(detail);
  if (issues) return `invalid data (${describeIssues(issues)})`;

  if (isStorageErrorLike(detail)) {
    const where = typeof detail.path === "string" ? ` in ${safePlanPath(detail.path)}` : "";
    const cause = detail.cause === undefined ? "" : ` (${describeDetail(detail.cause, context)})`;
    return `${redact(detail.code, context)}${where}${cause}`;
  }
  if (detail instanceof Error) return redact(detail.message, context);
  return Array.isArray(detail) ? "a list" : "an object";
}

const LEVEL_WIDTH = 5;

/** `2026-12-07 14:03:12 -08:00`: local time, with its offset from UTC. */
export function logTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const zone = `${sign}${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())} ${zone}`
  );
}

/** One line of the log: time, level, message and details, all made safe, with no line breaks inside. */
export function formatLine(
  date: Date,
  level: string,
  message: string,
  details: readonly unknown[],
  context: RedactContext = NO_CONTEXT,
): string {
  const parts = [redact(message, context), ...details.map((detail) => describeDetail(detail, context))];
  const text = parts.join(" — ").replace(/\s*[\r\n]+\s*/g, " ");
  return `${logTime(date)}  ${level.toUpperCase().padEnd(LEVEL_WIDTH)}  ${text}`;
}
