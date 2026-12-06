/**
 * Renders one page of a PDF map to an image, with pdf.js (Mozilla's PDF
 * renderer, as used in Firefox). pdf.js is loaded only when a PDF map is
 * actually shown, so it costs nothing at startup or for image maps. The PDF
 * itself is stored untouched; this only makes a picture of it for the screen.
 */

/** Wide enough to stay sharp at full column width on a high-density display. */
const RENDER_WIDTH = 1600;

import { loadPdfjs } from "./pdfjs";

export interface RenderedPdfPage {
  /** An object URL for a PNG of the page — revoke it when done. */
  url: string;
  /** How many pages the PDF has. */
  pageCount: number;
  /** The page actually rendered — `page`, clamped into range. */
  page: number;
}

/** Renders `page` (1-based) of the PDF in `bytes` as a PNG object URL. */
export async function renderPdfPage(bytes: Uint8Array, page: number, width = RENDER_WIDTH): Promise<RenderedPdfPage> {
  const { getDocument } = await loadPdfjs();
  // pdf.js takes ownership of the buffer it's given, so hand it a copy.
  const task = getDocument({ data: bytes.slice() });
  try {
    const document = await task.promise;
    const pageCount = document.numPages;
    const pageNumber = Math.min(Math.max(1, page), pageCount);
    const pdfPage = await document.getPage(pageNumber);
    const unscaled = pdfPage.getViewport({ scale: 1 });
    const viewport = pdfPage.getViewport({ scale: width / unscaled.width });

    const canvas = window.document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await pdfPage.render({ canvas, viewport }).promise;

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("The page couldn't be turned into an image.");
    return { url: URL.createObjectURL(blob), pageCount, page: pageNumber };
  } finally {
    void task.destroy();
  }
}
