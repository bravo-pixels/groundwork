import { Link } from "react-router";
import { SavePdfHint } from "@/components/SavePdfHint";
import { platform, shortcut } from "@/lib/platform";
import { HelpQuestion } from "../HelpQuestion";

/*
 * Describes: docs/printing.md, the print view (PrintView.tsx) and the print
 * links (printSections.ts printLinkFor). Each system's print dialog saves a PDF
 * its own way; check these names when testing on Windows and Linux
 * (docs/windows-and-linux.md, Phase 3).
 */

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** Printing and saving a PDF (docs/help.md, topic 5). */
export function PrintingTopic() {
  return (
    <>
      <p>
        Your plan prints the way the paper plan is laid out: each section starts on a new page, in the same order, with
        the same headings. Print the whole plan for your binder, or just the pages you've changed and swap them in.
      </p>
      <p>
        <strong className="font-medium">Printing.</strong> At the top right of most pages is a print button:{" "}
        <em>Print plan</em> on Overview, and <em>Print this section</em> on a section. It opens{" "}
        <em>Print your plan</em>, which shows the pages as they'll print, with boxes to tick for what goes in. Choose{" "}
        <em>Print…</em> when it looks right.{" "}
        {platform() === "mac" ? (
          <>
            <em>File → Print…</em> ({shortcut("P")})
          </>
        ) : (
          shortcut("P")
        )}{" "}
        opens the same page for the whole plan.
      </p>
      <p>
        <strong className="font-medium">Saving a PDF.</strong> To send your plan to someone, or keep a copy that opens
        anywhere, choose <em>Print…</em> as usual, then <SavePdfHint />.
      </p>
      <p>
        Sections you haven't filled in yet print as blank pages with lines to write on, so a printed plan also works as
        a worksheet to fill in by hand.
      </p>

      <h3 className="heading-3 mt-2">Questions</h3>
      <HelpQuestion id="printing-worksheets" question="How do I print my filled-in assessment worksheets?">
        On <em>Print your plan</em>, tick the guidelines under <em>Appendix: filled-in worksheets</em>. Or print one
        assessment, worksheets and all, with <em>Print this assessment</em> on its page.
      </HelpQuestion>
      <HelpQuestion id="printing-ink" question="Can I leave out the photos to save ink?">
        Yes. Untick <em>Photos at the end of each section</em>. Photo points and the before-and-after photos of your
        projects still print, since they're part of the plan itself.
      </HelpQuestion>
      <HelpQuestion id="printing-date" question="How will I know which printed pages are newest?">
        Each section's first page says the date it was printed, so the newer page is easy to spot in your binder.
      </HelpQuestion>

      <p>
        Go to{" "}
        <Link to="/print" className={linkClass}>
          Print your plan
        </Link>
        .
      </p>
    </>
  );
}
