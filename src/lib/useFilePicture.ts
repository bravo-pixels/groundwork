import { useEffect, useRef, useState } from "react";
import { renderPdfPage } from "@/lib/pdfMap";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";

export type FilePicture =
  | { status: "waiting" }
  | { status: "ready"; url: string; /** For a PDF, the page drawn: the one asked for, kept in range. */ page: number }
  | { status: "error"; message: string };

interface FilePictureOptions {
  /** The file's type. `application/pdf` draws one page with pdf.js; anything else is shown as it is. */
  type: string;
  /** For a PDF, the page to draw (1-based). */
  page?: number;
  /** For a PDF, how wide to draw it, in pixels. */
  width?: number;
  /**
   * Read the file only while its element is near the screen, and let it go
   * again once it's well past. For long grids of photos: memory then holds
   * about a screenful, however many there are (docs/photos.md, *Loading*).
   */
  lazy?: boolean;
  /** The file's contents when it isn't saved yet. `path` then only names it. */
  bytes?: Uint8Array;
}

/** How far off the screen a lazy picture is read, and let go beyond. */
const NEAR = "800px";

const lazyLoading = typeof IntersectionObserver !== "undefined";

/**
 * A file from the plan folder as something an <img> can show: an object URL
 * for an image, or for a PDF a picture of one page. Late results are ignored
 * and every URL is freed. `path` null shows nothing. Attach `ref` to the
 * element that stands for the picture when `lazy` is set.
 */
export function useFilePicture(
  adapter: StorageAdapter,
  path: string | null,
  { type, page = 1, width, lazy = false, bytes }: FilePictureOptions,
) {
  const isPdf = type === "application/pdf";
  const pdfPage = isPdf ? page : 1;
  const [element, setElement] = useState<Element | null>(null);
  // Which time the element came near (null while it's away). A picture is shown
  // only on the visit that read it, never one that has since been let go.
  const visits = useRef(0);
  const [near, setNear] = useState<number | null>(lazy && lazyLoading ? null : 0);
  const [shown, setShown] = useState<{ key: string; picture: FilePicture } | null>(null);
  // Kept per file, not per page, so a page selector stays put while another page draws.
  const [pages, setPages] = useState<{ path: string; count: number } | null>(null);
  const key = `${path}|${type}|${pdfPage}|${width}|${near}`;

  useEffect(() => {
    if (!lazy || !lazyLoading || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const nowNear = entries[entries.length - 1]?.isIntersecting;
        setNear((current) => (nowNear ? (current ?? ++visits.current) : null));
      },
      { rootMargin: NEAR },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [lazy, element]);

  useEffect(() => {
    if (path === null || near === null) return;
    let cancelled = false;
    let url: string | null = null;

    async function draw(): Promise<{ url: string; page: number; pageCount: number }> {
      let contents = bytes;
      if (!contents) {
        const result = await adapter.readBinary(path!);
        if (!result.ok) throw new Error(result.error.message);
        contents = result.value;
      }
      if (isPdf) return renderPdfPage(contents, pdfPage, width);
      return { url: URL.createObjectURL(new Blob([contents as BlobPart], { type })), page: 1, pageCount: 1 };
    }

    draw().then(
      (drawn) => {
        if (cancelled) return URL.revokeObjectURL(drawn.url);
        url = drawn.url;
        setShown({ key, picture: { status: "ready", url: drawn.url, page: drawn.page } });
        setPages({ path: path!, count: drawn.pageCount });
      },
      (error: unknown) => {
        if (!cancelled) setShown({ key, picture: { status: "error", message: error instanceof Error ? error.message : String(error) } });
      },
    );

    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [adapter, path, bytes, type, isPdf, pdfPage, width, near, key]);

  const picture: FilePicture = shown && shown.key === key ? shown.picture : { status: "waiting" };
  return { ref: setElement, picture, pageCount: pages && pages.path === path ? pages.count : null };
}
