import { useOutletContext } from "react-router";
import { PrintView } from "@/features/export/PrintView";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** The printable plan (docs/printing.md) — outside the sidebar shell, so only the document prints. */
export function PrintPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  return <PrintView adapter={adapter} />;
}
