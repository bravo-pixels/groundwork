/** This app's version, from package.json (see vite.config.ts). */
export const APP_VERSION: string = __APP_VERSION__;

/** Where Groundwork's source and releases are published (docs/going-public.md). */
export const SOURCE_URL = "https://github.com/bravo-pixels/groundwork";

/** "1.2.3" as numbers, or `null` for anything else ("dev", "unknown"). */
function parse(version: string): [number, number, number] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null;
}

/**
 * Whether `version` is newer than `than`. A version that isn't plain
 * "major.minor.patch" is never newer, and nothing is newer than it — so an
 * unusual version can't lock a plan (docs/audit-2026-11.md, A-04).
 */
export function isNewerVersion(version: string, than: string): boolean {
  const a = parse(version);
  const b = parse(than);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i]! !== b[i]!) return a[i]! > b[i]!;
  }
  return false;
}
