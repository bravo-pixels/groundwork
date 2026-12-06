import { z } from "zod";

/**
 * The list of plans this computer knows about (docs/plans.md). A plan is a
 * folder; `name` is a copy of its property's name for showing in the list,
 * blank until the plan has been opened. `restoredOn` is the day a backup was
 * restored into it, or `null` for a plan that wasn't.
 */
export const PlanEntrySchema = z.object({
  path: z.string(),
  name: z.string(),
  restoredOn: z.string().nullable(),
});

export type PlanEntry = z.infer<typeof PlanEntrySchema>;

/** Adds a plan, or updates the one already at that path, which keeps its place. */
export function addPlan(plans: PlanEntry[], entry: PlanEntry): PlanEntry[] {
  if (!plans.some((plan) => plan.path === entry.path)) return [...plans, entry];
  return plans.map((plan) => (plan.path === entry.path ? entry : plan));
}

/** Makes sure a folder is on the list, leaving it as it is if it already was. */
export function ensurePlan(plans: PlanEntry[], path: string): PlanEntry[] {
  if (plans.some((plan) => plan.path === path)) return plans;
  return [...plans, { path, name: "", restoredOn: null }];
}

export function removePlan(plans: PlanEntry[], path: string): PlanEntry[] {
  return plans.filter((plan) => plan.path !== path);
}

export function renamePlan(plans: PlanEntry[], path: string, name: string): PlanEntry[] {
  return ensurePlan(plans, path).map((plan) => (plan.path === path ? { ...plan, name } : plan));
}

export function relocatePlan(plans: PlanEntry[], from: string, to: string): PlanEntry[] {
  return plans.map((plan) => (plan.path === from ? { ...plan, path: to } : plan));
}

/** How a plan reads in the list: its name, or its folder's until it has one. */
export function planLabel(plan: PlanEntry): string {
  const name = plan.name || plan.path.split(/[/\\]/).filter(Boolean).pop() || plan.path;
  return plan.restoredOn ? `${name}, restored ${plan.restoredOn}` : name;
}

/** Whether `path` is one of the plans, or inside one. */
export function isInsidePlan(path: string, plans: PlanEntry[]): boolean {
  const clean = (p: string) => p.replace(/[/\\]+$/, "");
  const target = clean(path);
  return plans.some((plan) => {
    const root = clean(plan.path);
    return target === root || target.startsWith(`${root}/`) || target.startsWith(`${root}\\`);
  });
}
