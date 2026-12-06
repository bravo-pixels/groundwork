import { goalsPath } from "../planPaths";
import { GoalsSchema } from "../goals";
import { isRecord, type Migration } from "./migration";

/** The labels the categories had when they were shown (until v1.1.2). */
const LABELS: Record<string, string> = {
  "quality-of-life": "quality of life",
  "natural-resources": "natural resources",
  "production-economic": "production/economic",
};

function goalsOf(json: unknown): Record<string, unknown>[] {
  if (!isRecord(json) || !Array.isArray(json.goals)) return [];
  return json.goals.filter(isRecord);
}

/**
 * Goals no longer have categories (decided 2026-12-04, docs/goals.md): the
 * `categories` key comes off every goal in `goals.json`; nothing else changes.
 */
export const goalCategories: Migration = {
  id: "2026-12-goal-categories",
  path: goalsPath,
  schema: GoalsSchema,
  needed: (json) => goalsOf(json).some((goal) => "categories" in goal),
  describe(json) {
    const items = goalsOf(json).flatMap((goal) => {
      const categories = Array.isArray(goal.categories) ? goal.categories : [];
      if (categories.length === 0) return [];
      const names = categories.map((c) => LABELS[String(c)] ?? String(c)).join(", ");
      return [`“${String(goal.text)}” (${names})`];
    });
    const summary =
      items.length === 0
        ? "Goals: the quality of life, natural resources and production/economic categories are no longer used. None of your goals had one, so nothing you wrote is removed."
        : `Goals: the quality of life, natural resources and production/economic categories are no longer used. They'll be removed from ${items.length === 1 ? "this goal" : `these ${items.length} goals`}:`;
    return { summary, items };
  },
  apply(json) {
    if (!isRecord(json) || !Array.isArray(json.goals)) return json;
    return {
      ...json,
      goals: json.goals.map((goal: unknown) => {
        if (!isRecord(goal)) return goal;
        const rest = { ...goal };
        delete rest.categories;
        return rest;
      }),
    };
  },
};
