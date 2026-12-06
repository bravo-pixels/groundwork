import { useOutletContext } from "react-router";
import { ProjectRecord } from "@/features/actions/ProjectRecord";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** Template p. 13: the project record, every done action (docs/goals.md, *One list of actions*). */
export function ProjectRecordPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const actions = usePlanStore((state) => state.actions);

  // RequirePlanFolder only renders this route once the plan is ready.
  if (!actions) return null;

  return <ProjectRecord adapter={adapter} actions={actions.actions} />;
}
