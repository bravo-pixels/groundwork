/** Letters, numbers, spaces and hyphens only: safe in a file or folder name on every system. */
export function plainWords(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 -]+/g, " ")
    .replace(/^[\s-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}
