import { z } from "zod";

/**
 * Major goals and the reality check — `properties/<id>/goals.json`, template
 * p. 10 (see docs/goals.md). Goals are kept in the user's order.
 */

export const GoalSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  /**
   * Where it was added from, if anywhere: `assessment:<guideline>:<goal id>`
   * for an assessment summary's goal, `example:<n>` for one of EM 9335's
   * sample goals. The text is a copy; editing it doesn't change the source.
   */
  from: z.array(z.string()).default([]),
});
export type Goal = z.infer<typeof GoalSchema>;

export const GoalsSchema = z.object({
  schemaVersion: z.literal(1),
  goals: z.array(GoalSchema).refine((goals) => new Set(goals.map((g) => g.id)).size === goals.length, {
    message: "Goal ids must be unique.",
  }),
  /** One box, as on paper — HTML from the editor. */
  realityCheck: z.string(),
  updatedAt: z.iso.datetime(),
});
export type Goals = z.infer<typeof GoalsSchema>;

export function emptyGoals(): Goals {
  return { schemaVersion: 1, goals: [], realityCheck: "", updatedAt: new Date().toISOString() };
}

/** The `from` key for an assessment summary's goal. */
export function assessmentGoalKey(guideline: string, goalId: string): string {
  return `assessment:${guideline}:${goalId}`;
}
