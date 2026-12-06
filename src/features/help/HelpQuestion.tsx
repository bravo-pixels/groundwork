import type { ReactNode } from "react";

/**
 * One question under a help topic's *Questions* (docs/help.md): a heading
 * with its own anchor, `<topic>-<id>`, so another page can link straight to
 * it. The id is a fixed slug, never made from the wording.
 */
export function HelpQuestion({ id, question, children }: { id: string; question: string; children: ReactNode }) {
  return (
    <div>
      <h4 id={id} className="scroll-mt-12 text-sm font-medium text-foreground">
        {question}
      </h4>
      <p className="mt-1">{children}</p>
    </div>
  );
}
