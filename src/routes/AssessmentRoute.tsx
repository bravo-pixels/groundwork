import { Link, useOutletContext, useParams } from "react-router";
import { AssessmentPage } from "@/features/assessments/AssessmentPage";
import { guideline, isGuidelineId } from "@/lib/schema/guidelines";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

export function AssessmentRoute() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const { guideline: guidelineParam, step } = useParams();
  const assessments = usePlanStore((state) => state.assessments);
  const chosen = usePlanStore((state) => state.property?.assessments);

  if (!assessments || !chosen) return null;

  const entry = isGuidelineId(guidelineParam) ? guideline(guidelineParam) : null;
  if (!entry || !entry.content || !chosen.includes(entry.id)) {
    return (
      <p className="text-sm text-muted-foreground">
        That assessment isn't part of your plan.{" "}
        <Link to="/assessments" className="underline underline-offset-2">
          Choose your assessments
        </Link>
        .
      </p>
    );
  }

  return (
    <AssessmentPage
      adapter={adapter}
      entry={{ ...entry, content: entry.content }}
      assessment={assessments[entry.id]}
      stepSlug={step}
    />
  );
}
