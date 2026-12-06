import { openRichTextLink } from "@/components/richTextLinks";
import { hasText } from "@/features/overview/text";
import { printableHtml } from "./printableHtml";
import { WritingLines } from "./WritingLines";

/**
 * A rich-text box of the plan, as written — or, left empty, its prompt and
 * lines to write on.
 */
export function PrintRichText({ html, prompt, lines = 6 }: { html: string; prompt?: string; lines?: number }) {
  if (hasText(html)) {
    // Safe to show: printableHtml keeps only what the editor itself allows.
    return (
      <div
        className="plan-prose max-w-none"
        onClick={(event) => openRichTextLink(event.target) && event.preventDefault()}
        dangerouslySetInnerHTML={{ __html: printableHtml(html) }}
      />
    );
  }
  return (
    <div>
      {prompt && <p className="font-sans text-xs text-muted-foreground">{prompt}</p>}
      <span className="sr-only">Not filled in</span>
      <WritingLines count={lines} />
    </div>
  );
}
