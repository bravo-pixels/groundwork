/**
 * A number input's value as acres, or `null` when it's blank — for every
 * form with an acres field (property acreage, zones). react-hook-form
 * also runs this over the field's starting value, which is `null` for a blank
 * line — and `Number(null)` is 0, so `null` must be passed through, not
 * converted, or every untouched line would save as a real 0 acres.
 */
export function toAcres(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  return Number(value);
}
