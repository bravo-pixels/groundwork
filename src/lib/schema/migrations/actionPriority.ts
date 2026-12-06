import { actionsPath } from "../planPaths";
import { ActionsSchema } from "../actions";
import { isRecord, type Migration } from "./migration";

/** The status labels when other projects were dropped (v1.2). */
const STATUS: Record<string, string> = {
  planned: "planned",
  "in-progress": "in progress",
  done: "done",
  dropped: "dropped",
};

function actionsOf(json: unknown): Record<string, unknown>[] {
  if (!isRecord(json) || !Array.isArray(json.actions)) return [];
  return json.actions.filter(isRecord);
}

const SUMMARY = "Priority actions: other projects are no longer kept in a list of their own.";

/**
 * Every action is a priority action (decided 2026-12-04, docs/goals.md, *One
 * list of actions*): the `priority` key comes off every action in
 * `actions.json`, and those that were other projects (`priority: false`)
 * move after the rest, each list keeping its order. Nothing else changes.
 */
export const actionPriority: Migration = {
  id: "2026-12-action-priority",
  path: actionsPath,
  schema: ActionsSchema,
  needed: (json) => actionsOf(json).some((action) => "priority" in action),
  describe(json) {
    const items = actionsOf(json)
      .filter((action) => action.priority === false)
      .map((action) => `“${String(action.title)}” (${STATUS[String(action.status)] ?? String(action.status)})`);
    const summary =
      items.length === 0
        ? `${SUMMARY} You had none, so nothing moves.`
        : `${SUMMARY} ${items.length === 1 ? "This one joins" : `These ${items.length} join`} the end of your priority actions:`;
    return { summary, items };
  },
  apply(json) {
    if (!isRecord(json) || !Array.isArray(json.actions)) return json;
    const all: unknown[] = json.actions;
    const isOther = (action: unknown) => isRecord(action) && action.priority === false;
    const ordered = [...all.filter((a) => !isOther(a)), ...all.filter(isOther)];
    return {
      ...json,
      actions: ordered.map((action) => {
        if (!isRecord(action)) return action;
        const rest = { ...action };
        delete rest.priority;
        return rest;
      }),
    };
  },
};
