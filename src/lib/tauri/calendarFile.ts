import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";

/**
 * Saving the calendar file (docs/calendar.md). It goes wherever the user
 * chooses, outside the plan folder, so it doesn't pass through the storage
 * adapter — as with backups. The save dialog grants the chosen path, which
 * is what lets the write through the `fs` scope.
 */
export type CalendarFileResult<T> = { ok: true; value: T } | { ok: false; message: string };

function failure(cause: unknown): { ok: false; message: string } {
  return { ok: false, message: cause instanceof Error ? cause.message : String(cause) };
}

/** The system's save dialog. Resolves to `null` if the user cancels. */
export async function chooseCalendarDestination(suggestedName: string): Promise<CalendarFileResult<string | null>> {
  try {
    const value = await save({
      title: "Add to calendar",
      defaultPath: suggestedName,
      filters: [{ name: "Calendar file", extensions: ["ics"] }],
    });
    return { ok: true, value };
  } catch (cause) {
    return failure(cause);
  }
}

/** Writes the calendar's text to the path the save dialog gave. */
export async function writeCalendarFile(path: string, text: string): Promise<CalendarFileResult<void>> {
  try {
    await writeTextFile(path, text);
    return { ok: true, value: undefined };
  } catch (cause) {
    return failure(cause);
  }
}
