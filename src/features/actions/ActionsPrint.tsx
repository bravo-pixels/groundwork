import { openRichTextLink } from "@/components/richTextLinks";
import { printableHtml } from "@/features/export/printableHtml";
import { WritingLines } from "@/features/export/WritingLines";
import { hasText } from "@/features/overview/text";
import type { Action } from "@/lib/schema/actions";
import type { Goal } from "@/lib/schema/goals";
import { formatPlanDate } from "@/lib/schema/planDate";
import { PLAN_GOALS } from "@/lib/schema/planGoalsCanon";
import { listedActions, projectRecord } from "./actionLinks";
import { recordDates, dollars } from "./actionText";

/** Template p. 11: the priority actions planned or in progress, numbered, each with its steps beneath — or five lines to write on. */
export function PriorityListPrint({ actions }: { actions: Action[] }) {
  const priority = listedActions(actions);
  return (
    <div>
      <p className="font-sans text-xs text-muted-foreground">{PLAN_GOALS.priorityActions.prompt}</p>
      {priority.length === 0 ? (
        <div className="mt-2 font-serif">
          <span className="sr-only">None listed</span>
          <ol aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <li key={i} className="flex items-end gap-2">
                <span className="w-5 pb-1 text-right">{i + 1}.</span>
                <div className="flex-1">
                  <WritingLines count={3} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <ol className="mt-2 list-decimal pl-6 font-serif">
          {priority.map((action) => (
            <li key={action.id} className="py-1 break-inside-avoid">
              {action.title}
              {action.steps.length > 0 && (
                <ul className="list-[circle] pl-6 text-sm">
                  {action.steps.map((step) => (
                    <li key={step.id}>{step.text}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Rich text inside a table cell — the cell stays empty if nothing was written. */
function CellHtml({ html }: { html: string }) {
  if (!hasText(html)) return null;
  // Safe to show: printableHtml keeps only what the editor itself allows.
  return (
    <div
      className="plan-prose max-w-none text-xs"
      onClick={(event) => openRichTextLink(event.target) && event.preventDefault()}
      dangerouslySetInnerHTML={{ __html: printableHtml(html) }}
    />
  );
}

function PlanTable({ actions, goals, blankRows }: { actions: Action[]; goals: Goal[]; blankRows: number }) {
  const cell = "border border-foreground/40 px-1.5 py-1 align-top";
  const head = `${cell} text-left font-sans text-[0.65rem] leading-tight font-semibold`;
  return (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr>
          <th scope="col" className={`${head} w-[18%]`}>
            Priority action/objective
          </th>
          <th scope="col" className={`${head} w-[32%]`}>
            Project description. Specify what will be done.
          </th>
          <th scope="col" className={`${head} w-[9%]`}>
            Start date
          </th>
          <th scope="col" className={`${head} w-[9%]`}>
            Target end date
          </th>
          <th scope="col" className={`${head} w-[12%]`}>
            Who will do it
          </th>
          <th scope="col" className={head}>
            Resources needed — funds, equipment or technical assistance
          </th>
        </tr>
      </thead>
      <tbody className="font-serif">
        {actions.map((action) => {
          const served = goals.filter((goal) => action.goalIds.includes(goal.id));
          return (
            <tr key={action.id} className="break-inside-avoid">
              <th scope="row" className={`${cell} text-left font-normal`}>
                {action.title}
              </th>
              <td className={cell}>
                <CellHtml html={action.description} />
                {action.steps.length > 0 && (
                  <>
                    <p className="mt-1 font-sans text-[0.65rem] font-semibold">Steps</p>
                    <ol className="list-decimal pl-4">
                      {action.steps.map((step) => (
                        <li key={step.id}>
                          {step.text}
                          {step.done && <span className="font-sans text-[0.65rem]"> (done)</span>}
                        </li>
                      ))}
                    </ol>
                  </>
                )}
                {served.length > 0 && (
                  <p className="mt-1">
                    <span className="font-sans text-[0.65rem] font-semibold">Goals: </span>
                    {served.map((goal) => goal.text).join("; ")}
                  </p>
                )}
              </td>
              <td className={cell}>{action.startDate ? formatPlanDate(action.startDate) : ""}</td>
              <td className={cell}>{action.targetEndDate ? formatPlanDate(action.targetEndDate) : ""}</td>
              <td className={cell}>{action.who}</td>
              <td className={cell}>
                <CellHtml html={action.resources} />
                {action.budget !== null && <p className="mt-1">Total budget {dollars(action.budget)}</p>}
              </td>
            </tr>
          );
        })}
        {Array.from({ length: blankRows }, (_, i) => (
          <tr key={`blank-${i}`} aria-hidden="true">
            {Array.from({ length: 6 }, (_, j) => (
              <td key={j} className={`${cell} h-28`} />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Template p. 12: the priority action plan as a table, for the actions on p. 11; done ones are on p. 13. */
export function ActionPlanPrint({ actions, goals }: { actions: Action[]; goals: Goal[] }) {
  const priority = listedActions(actions);
  return (
    <>
      <p className="font-sans text-xs text-muted-foreground">{PLAN_GOALS.priorityActions.smart}</p>
      <PlanTable actions={priority} goals={goals} blankRows={priority.length === 0 ? 4 : 0} />
    </>
  );
}

/** Template p. 13: the project record — every done action, newest first; with none, five rows to write in. */
export function ProjectRecordPrint({ actions }: { actions: Action[] }) {
  const done = projectRecord(actions);
  const cell = "border border-foreground/40 px-1.5 py-1 align-top";
  const head = `${cell} text-left font-sans text-[0.65rem] leading-tight font-semibold`;
  return (
    <>
      <p className="font-sans text-xs text-muted-foreground">Keep track of your completed projects with this form.</p>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th scope="col" className={`${head} w-[24%]`}>
              Project
            </th>
            <th scope="col" className={`${head} w-[16%]`}>
              Start/end date
            </th>
            <th scope="col" className={`${head} w-[12%]`}>
              Cost
            </th>
            <th scope="col" className={head}>
              Notes
            </th>
          </tr>
        </thead>
        <tbody className="font-serif">
          {done.map((action) => (
            <tr key={action.id} className="break-inside-avoid">
              <th scope="row" className={`${cell} text-left font-normal`}>
                {action.title}
              </th>
              <td className={cell}>{recordDates(action)}</td>
              <td className={cell}>{dollars(action.completion.cost)}</td>
              <td className={`${cell} whitespace-pre-line`}>{action.completion.notes}</td>
            </tr>
          ))}
          {Array.from({ length: done.length === 0 ? 5 : 0 }, (_, i) => (
            <tr key={`blank-${i}`} aria-hidden="true">
              {Array.from({ length: 4 }, (_, j) => (
                <td key={j} className={`${cell} h-32`} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
