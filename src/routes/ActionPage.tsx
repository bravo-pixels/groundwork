import { Link, useOutletContext, useParams } from "react-router";
import { ActionEditor } from "@/features/actions/ActionEditor";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

/** One action's own page: its plan (template p. 12). */
export function ActionPage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const { actionId } = useParams();
  const actions = usePlanStore((state) => state.actions);
  const goals = usePlanStore((state) => state.goals);
  const zones = usePlanStore((state) => state.zones);
  const assessments = usePlanStore((state) => state.assessments);

  // RequirePlanFolder only renders this route once the plan (and so all of these) is ready.
  if (!actions || !goals || !zones || !assessments) return null;

  const action = actions.actions.find((a) => a.id === actionId);
  if (!action) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="heading-1">Action not found</h1>
        <p className="text-sm text-muted-foreground">
          This action isn't in your plan any more.{" "}
          <Link to="/actions" className="text-foreground underline underline-offset-2">
            Back to Priority actions
          </Link>
        </p>
      </div>
    );
  }

  return (
    <ActionEditor
      key={action.id}
      adapter={adapter}
      initial={action}
      actions={actions.actions}
      goals={goals.goals}
      zones={zones.zones}
      assessments={assessments}
    />
  );
}
