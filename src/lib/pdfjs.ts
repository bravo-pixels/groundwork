/**
 * pdf.js (Mozilla's PDF reader, as used in Firefox), loaded only when a PDF
 * is actually shown or read — it costs nothing at startup. Shared by PDF maps
 * and attachments.
 */
let pdfjs: Promise<typeof import("pdfjs-dist")> | null = null;

export function loadPdfjs() {
  pdfjs ??= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(
    ([lib, worker]) => {
      lib.GlobalWorkerOptions.workerSrc = worker.default;
      return lib;
    },
  );
  return pdfjs;
}

/** Text kept per attachment for search — enough for any ordinary document, without bloating its sidecar. */
const MAX_TEXT = 200_000;

/**
 * The text in a PDF, page by page, for search (docs/margin-objects.md,
 * settled answer 3). A scanned PDF with no text layer gives "". Never
 * throws: a PDF pdf.js can't read is simply not searchable by its contents.
 */
export async function pdfText(bytes: Uint8Array): Promise<string> {
  try {
    const { getDocument } = await loadPdfjs();
    const task = getDocument({ data: bytes.slice() });
    try {
      const document = await task.promise;
      const pages: string[] = [];
      let length = 0;
      for (let n = 1; n <= document.numPages && length < MAX_TEXT; n++) {
        const content = await (await document.getPage(n)).getTextContent();
        const text = content.items
          .map((item) => ("str" in item ? item.str + (item.hasEOL ? "\n" : " ") : ""))
          .join("")
          .replace(/[ \t]+/g, " ")
          .trim();
        pages.push(text);
        length += text.length;
      }
      return pages.join("\n\n").slice(0, MAX_TEXT);
    } finally {
      void task.destroy();
    }
  } catch {
    return "";
  }
}
