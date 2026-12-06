import type { ReactNode } from "react";

/** A box's heading inside a printed section — kept on the same sheet as what follows it. */
export function PrintHeading({ children }: { children: ReactNode }) {
  return <h3 className="font-sans text-sm font-semibold break-after-avoid">{children}</h3>;
}
