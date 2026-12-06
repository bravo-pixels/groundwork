import { z } from "zod";
import { GUIDELINE_IDS } from "./assessmentGuideline";
import { PlanDateSchema, SEASONS, SeasonRefSchema } from "./planDate";

/**
 * Priority actions — `properties/<id>/actions.json`, template pp. 11–13
 * (see docs/goals.md). One record per action, carried from planned to done
 * to monitored. The array's order is the priority order the user gives.
 */

export const ACTION_STATUSES = ["planned", "in-progress", "done", "dropped"] as const;
export type ActionStatus = (typeof ACTION_STATUSES)[number];

/** One-off reminders an action can have: when its start season comes, when its due season comes. */
export const ACTION_REMINDERS = ["start", "due"] as const;
export type ActionReminder = (typeof ACTION_REMINDERS)[number];

export const ActionStepSchema = z.object({
  id: z.string(),
  text: z.string().min(1),
  done: z.boolean(),
});
export type ActionStep = z.infer<typeof ActionStepSchema>;

/** An assessment follow-up the action was made from. Several follow-ups can share one action. */
export const ActionSourceSchema = z.object({
  assessment: z.enum(GUIDELINE_IDS),
  followUpId: z.string(),
});
export type ActionSource = z.infer<typeof ActionSourceSchema>;

/**
 * The project record's part of an action (template p. 13), shown once it's
 * Done. When work began is the action's own `startDate` (docs/goals.md, *A
 * shorter record on each action*).
 */
export const ActionCompletionSchema = z.object({
  /** When it was finished: filled in with the month it was marked Done, and correctable. */
  endDate: PlanDateSchema.nullable(),
  /** Dollars; `null` if not entered. */
  cost: z.number().nonnegative().nullable(),
  /** Plain text with line breaks — it prints in a narrow table column. */
  notes: z.string(),
});
export type ActionCompletion = z.infer<typeof ActionCompletionSchema>;

export const EMPTY_COMPLETION: ActionCompletion = { endDate: null, cost: null, notes: "" };

/** One visit on the monitoring sheet (template p. 15) — the plan's `MonitoringNote`. */
export const MonitoringVisitSchema = z.object({
  id: z.string(),
  date: PlanDateSchema.nullable(),
  /** How are things looking? The progress — plain text. */
  notes: z.string(),
  /** Any maintenance needed — plain text. */
  followUp: z.string(),
  /** Remind me of the follow-up each of these seasons (docs/reminders.md). Added in v0.12.0. */
  remindEach: z.array(z.enum(SEASONS)).default([]),
  /** The last season its reminder was marked done. */
  reminderDone: SeasonRefSchema.nullable().default(null),
});
export type MonitoringVisit = z.infer<typeof MonitoringVisitSchema>;

/**
 * Monitoring (template pp. 14–15, docs/goals.md step 3). The action's photos
 * aren't here: they list `action:<id>` in their sidecars' places. Its before
 * and after are the pair at the first photo point in `pointIds`
 * (docs/photos.md, *Simpler photos*).
 */
export const ActionMonitoringSchema = z.object({
  /** p. 14's notes line — plain text. */
  photoNotes: z.string(),
  /** p. 15's notes line — plain text. */
  notes: z.string(),
  /** Photo points it's watched from. An id whose point was removed is ignored. */
  pointIds: z.array(z.string()),
  /** Visits, saved newest first (as shown); printed oldest first. */
  log: z.array(MonitoringVisitSchema),
});
export type ActionMonitoring = z.infer<typeof ActionMonitoringSchema>;

export function emptyMonitoring(): ActionMonitoring {
  return { photoNotes: "", notes: "", pointIds: [], log: [] };
}

export const ActionSchema = z.object({
  id: z.string(),
  /** The priority action or objective (p. 11; p. 12, first column). */
  title: z.string().min(1),
  status: z.enum(ACTION_STATUSES),
  /** What will be done, specifically — HTML. A measurable target goes here, as in EM 9335's sample. */
  description: z.string(),
  steps: z.array(ActionStepSchema).default([]),
  startDate: PlanDateSchema.nullable(),
  targetEndDate: PlanDateSchema.nullable(),
  /** In the user's words ("Me, with Dale from SWCD"); the contacts it names are in `contactIds`. */
  who: z.string(),
  /** Contacts doing the work. Added in v0.6.0; an id whose contact was deleted is ignored. */
  contactIds: z.array(z.string()).default([]),
  /** Funds, equipment or technical assistance — HTML. */
  resources: z.string(),
  /** Total budget in dollars; `null` if not entered. */
  budget: z.number().nonnegative().nullable(),
  /** The major goals it serves. An id whose goal was removed is ignored. */
  goalIds: z.array(z.string()).default([]),
  /** The management zones it's in. An id whose zone was removed is ignored. */
  zoneIds: z.array(z.string()).default([]),
  sources: z.array(ActionSourceSchema).default([]),
  /** Added in v0.3.1; actions saved before then load with it empty. */
  completion: ActionCompletionSchema.default(() => ({ ...EMPTY_COMPLETION })),
  /** Added in v0.3.2; actions saved before then load with it empty. */
  monitoring: ActionMonitoringSchema.default(emptyMonitoring),
  /** Remind me when its start season comes, its due season, or both (docs/reminders.md). Added in v0.12.0. */
  remind: z.array(z.enum(ACTION_REMINDERS)).default([]),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Action = z.infer<typeof ActionSchema>;

export const ActionsSchema = z.object({
  schemaVersion: z.literal(1),
  actions: z.array(ActionSchema).refine((actions) => new Set(actions.map((a) => a.id)).size === actions.length, {
    message: "Action ids must be unique.",
  }),
  updatedAt: z.iso.datetime(),
});
export type Actions = z.infer<typeof ActionsSchema>;

export function emptyActions(): Actions {
  return { schemaVersion: 1, actions: [], updatedAt: new Date().toISOString() };
}

/** A new action, planned, with nothing filled in but its title. */
export function newAction(title: string, fields: Partial<Action> = {}): Action {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    title,
    status: "planned",
    description: "",
    steps: [],
    startDate: null,
    targetEndDate: null,
    who: "",
    contactIds: [],
    resources: "",
    budget: null,
    goalIds: [],
    zoneIds: [],
    sources: [],
    completion: { ...EMPTY_COMPLETION },
    monitoring: emptyMonitoring(),
    remind: [],
    createdAt: now,
    updatedAt: now,
    ...fields,
  };
}
