import { platform } from "@/lib/platform";

/** How the system's print dialog saves a PDF, as the end of a sentence: "choose …". */
export function SavePdfHint() {
  const p = platform();
  if (p === "mac") {
    return (
      <>
        choose <em>PDF → Save as PDF</em> in the print dialog
      </>
    );
  }
  if (p === "windows") {
    return (
      <>
        choose <em>Microsoft Print to PDF</em> as the printer
      </>
    );
  }
  return (
    <>
      choose <em>Print to File</em> as the printer, with PDF as its format
    </>
  );
}
