import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintRichText } from "@/features/export/PrintRichText";
import { WritingLines } from "@/features/export/WritingLines";
import type { Goals } from "@/lib/schema/goals";
import { PLAN_GOALS } from "@/lib/schema/planGoalsCanon";

/** Template p. 10: the major goals and the reality check. */
export function GoalsPrint({ goals }: { goals: Goals }) {
  return (
    <>
      <div>
        <PrintHeading>Major goals</PrintHeading>
        <p className="mt-1 font-sans text-xs text-muted-foreground">{PLAN_GOALS.goals.prompt}</p>
        <div className="mt-2 font-serif">
          {goals.goals.length === 0 ? (
            <>
              <span className="sr-only">None listed</span>
              <ol aria-hidden="true">
                {Array.from({ length: 5 }, (_, i) => (
                  <li key={i} className="flex items-end gap-2">
                    <span className="w-5 pb-1 text-right">{i + 1}.</span>
                    <div className="flex-1">
                      <WritingLines count={2} />
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <ol className="list-decimal pl-6">
              {goals.goals.map((goal) => (
                <li key={goal.id} className="py-0.5 break-inside-avoid">
                  {goal.text}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <div>
        <PrintHeading>Reality check</PrintHeading>
        <div className="mt-2">
          <PrintRichText html={goals.realityCheck} prompt={PLAN_GOALS.realityCheck.questions.join(" ")} lines={10} />
        </div>
      </div>
    </>
  );
}
