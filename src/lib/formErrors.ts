/**
 * The first message in a React Hook Form field error. A plan date's error can
 * sit on the date itself or on one of its parts (its year, its day), so this
 * looks through nested errors too.
 */
export function firstErrorMessage(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const { message } = error as { message?: unknown };
  if (typeof message === "string" && message) return message;
  for (const value of Object.values(error)) {
    const nested = firstErrorMessage(value);
    if (nested) return nested;
  }
  return undefined;
}
