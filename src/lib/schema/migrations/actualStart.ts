import { actionsPath } from "../planPaths";
import { ActionsSchema } from "../actions";
import { formatPlanDate, PlanDateSchema, type PlanDate } from "../planDate";
import { isRecord, type Migration } from "./migration";

function actionsOf(json: unknown): Record<string, unknown>[] {
  if (!isRecord(json) || !Array.isArray(json.actions)) return [];
  return json.actions.filter(isRecord);
}

function planDate(value: unknown): PlanDate | null {
  const parsed = PlanDateSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

const same = (a: PlanDate | null, b: PlanDate | null) =>
  a?.year === b?.year && a?.season === b?.season && a?.month === b?.month && a?.day === b?.day;

/** The actual start date an action had, when it differs from its start date — the ones that change. */
function moved(action: Record<string, unknown>): { from: PlanDate | null; to: PlanDate } | null {
  const completion = isRecord(action.completion) ? action.completion : null;
  const actual = planDate(completion?.startDate);
  const start = planDate(action.startDate);
  return actual && !same(actual, start) ? { from: start, to: actual } : null;
}

const SUMMARY = "Actions: the record's actual start date is gone; an action's start date says when work began.";

/**
 * The record on an action is shorter (decided 2026-12-04, docs/goals.md, *A
 * shorter record on each action*): `completion.startDate` comes off every
 * action. Where it held a date other than the action's `startDate`, that date
 * becomes the `startDate`. Nothing else changes.
 */
export const actualStart: Migration = {
  id: "2026-12-actual-start",
  path: actionsPath,
  schema: ActionsSchema,
  needed: (json) => actionsOf(json).some((action) => isRecord(action.completion) && "startDate" in action.completion),
  describe(json) {
    const items = actionsOf(json).flatMap((action) => {
      const change = moved(action);
      if (!change) return [];
      const from = change.from ? `start date ${formatPlanDate(change.from)}` : "no start date";
      return [`“${String(action.title)}”: ${from} becomes ${formatPlanDate(change.to)}`];
    });
    const summary =
      items.length === 0
        ? `${SUMMARY} None of yours differed from the start date, so no dates change.`
        : `${SUMMARY} ${items.length === 1 ? "This start date changes" : `These ${items.length} start dates change`} to when the work actually began:`;
    return { summary, items };
  },
  apply(json) {
    if (!isRecord(json) || !Array.isArray(json.actions)) return json;
    return {
      ...json,
      actions: json.actions.map((action: unknown) => {
        if (!isRecord(action) || !isRecord(action.completion)) return action;
        const change = moved(action);
        const completion = { ...action.completion };
        delete completion.startDate;
        return { ...action, ...(change ? { startDate: change.to } : {}), completion };
      }),
    };
  },
};
