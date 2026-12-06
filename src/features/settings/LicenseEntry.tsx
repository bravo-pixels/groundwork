import { useState } from "react";
import type { LicensedPackage } from "./licenses";

/** One package: its name, version and license, and its full license text once opened. */
export function LicenseEntry({ item, text }: { item: LicensedPackage; text: string }) {
  // The texts add up to more than a megabyte, so each is only put on the page when it's opened.
  const [open, setOpen] = useState(false);
  return (
    <details className="text-sm" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer py-0.5">
        {item.name} <span className="text-muted-foreground">{item.version}</span>
        <span className="text-muted-foreground"> · {item.license || "license in the text"}</span>
      </summary>
      {open && (
        <pre className="mt-1 mb-3 max-h-80 overflow-auto rounded-md border border-border bg-muted p-3 text-xs whitespace-pre-wrap">
          {text}
        </pre>
      )}
    </details>
  );
}
