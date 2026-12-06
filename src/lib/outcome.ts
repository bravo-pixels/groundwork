/** The result of a step that starts with the user choosing something in a dialog. */
export type Outcome<T> = { status: "cancelled" } | { status: "failed"; message: string } | { status: "ok"; value: T };
