/**
 * A controllable stand-in for `@tauri-apps/plugin-dialog`, used to test
 * `chooseFolder()` in `planFolder.ts` without a real Tauri runtime.
 */

type OpenResult = string | string[] | null;

let queuedResult: OpenResult = null;
let queuedError: unknown = null;

/** Test setup: make the next `open()` call resolve to `result`. */
export function __setNextOpenResult(result: OpenResult): void {
  queuedError = null;
  queuedResult = result;
}

/** Test setup: make the next `open()` call reject with `error`. */
export function __setNextOpenError(error: unknown): void {
  queuedResult = null;
  queuedError = error;
}

export async function open(): Promise<OpenResult> {
  if (queuedError !== null) {
    const error = queuedError;
    queuedError = null;
    throw error;
  }
  const result = queuedResult;
  queuedResult = null;
  return result;
}
