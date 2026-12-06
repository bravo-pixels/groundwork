/** Lower case, accents taken off: "Élan" → "elan". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Whether `text` has every word of `search`, in any order, ignoring case and
 * accents — the search used on Field notes, Contacts and the other margin
 * pages. An empty search matches everything.
 */
export function matchesWords(text: string, search: string): boolean {
  const haystack = fold(text);
  return fold(search)
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}
