/**
 * A deterministic stand-in for `@tauri-apps/api/path`, used by the same
 * tests that mock `./fakeFs`. Real Tauri path functions also cross the IPC
 * bridge, so they don't work under Vitest either.
 */

export async function join(...paths: string[]): Promise<string> {
  return paths
    .flatMap((part) => part.split("/"))
    .filter((segment) => segment.length > 0)
    .join("/");
}

export async function dirname(path: string): Promise<string> {
  const parts = path.split("/").filter(Boolean);
  return parts.slice(0, -1).join("/");
}

export async function appConfigDir(): Promise<string> {
  return "fake-app-config";
}
