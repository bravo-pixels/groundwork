import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PrintSheetProps {
  id: string;
  title: string;
  /** e.g. the guideline a summary belongs to. */
  subtitle?: string;
  propertyName: string;
  printedOn: string;
  /** Every section after the first starts a new sheet, as each template page does. */
  first: boolean;
  children: ReactNode;
}

/**
 * One section of the printed plan — a template page, starting on a fresh
 * sheet. Its running line names the plan and the day it was printed, so a
 * reprinted section is easy to tell apart in the binder.
 */
export function PrintSheet({ id, title, subtitle, propertyName, printedOn, first, children }: PrintSheetProps) {
  const headingId = `print-${id}`;
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "plan-paper mx-auto w-full max-w-[8.5in] rounded-md border border-border px-[0.75in] py-[0.6in]",
        "print:max-w-none print:rounded-none print:border-0 print:p-0",
        !first && "break-before-page",
      )}
    >
      <p className="flex justify-between gap-4 border-b border-foreground/30 pb-1 font-sans text-[0.7rem] text-muted-foreground">
        <span>{propertyName} · Land Steward Property Management Plan</span>
        <span>Printed {printedOn} from Groundwork</span>
      </p>
      <h2 id={headingId} className="mt-6 font-serif text-2xl leading-tight break-after-avoid">
        {title}
      </h2>
      {subtitle && <p className="mt-1 font-sans text-sm text-muted-foreground">{subtitle}</p>}
      {/* Blocks, not flex: WebKit only breaks pages well between plain blocks (docs/printing.md, *Page breaks*). */}
      <div className="mt-6 space-y-6">{children}</div>
    </section>
  );
}
