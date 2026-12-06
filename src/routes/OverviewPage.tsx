import { useOutletContext } from "react-router";
import { Overview } from "@/features/overview/Overview";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function OverviewPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  return <Overview adapter={adapter} />;
}
