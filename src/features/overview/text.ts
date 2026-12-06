/**
 * Plain text from the rich text Groundwork saves (TipTap HTML) — for "has
 * this been written?" checks and short excerpts. Works without a DOM, so it
 * runs the same in tests.
 */

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " " };

export function htmlText(html: string): string {
  return html
    .replace(/<\/(p|li|h\d)>/g, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, name: string) => ENTITIES[name]!)
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether rich text has anything visible in it — an editor left with an empty paragraph doesn't. */
export function hasText(html: string): boolean {
  return htmlText(html) !== "";
}

/** The start of some text, cut at a word near `max` characters, with "…" if anything was cut. */
export function excerpt(text: string, max = 300): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.—-]+$/, "")}…`;
}
