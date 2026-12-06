import type { Outcome } from "@/lib/outcome";
import { FolderAdapter } from "@/lib/storage/FolderAdapter";
import { chooseFolder, createPlanFolder } from "@/lib/storage/planFolder";
import { isInsidePlan, type PlanEntry } from "@/lib/storage/planList";
import { plainWords } from "@/lib/plainWords";
import { setPlanFolderScope } from "@/lib/tauri/fsScope";
import { checkPlanFolder } from "@/stores/plan";

/** The paths of plans whose folders aren't where the list says. */
export async function findMissingPlans(plans: PlanEntry[]): Promise<string[]> {
  const missing: string[] = [];
  for (const plan of plans) {
    const found = await new FolderAdapter(plan.path).exists(".");
    if (found.ok && !found.value) missing.push(plan.path);
  }
  return missing;
}

/**
 * Asks for a folder and checks it holds a plan that opens. `others` are the
 * plans it mustn't be inside. Choosing a plan already listed is fine.
 */
export async function chooseExistingPlan(title: string, others: PlanEntry[]): Promise<Outcome<{ path: string; name: string }>> {
  const chosen = await chooseFolder(title);
  if (!chosen.ok) return { status: "failed", message: chosen.error.message };
  if (chosen.value === null) return { status: "cancelled" };
  const path = chosen.value;

  if (!others.some((plan) => plan.path === path) && isInsidePlan(path, others)) {
    return { status: "failed", message: "That folder is inside one of your plans. Choose the plan's own folder." };
  }
  const scoped = await setPlanFolderScope(path);
  if (!scoped.ok) return { status: "failed", message: scoped.error.message };

  const checked = await checkPlanFolder(new FolderAdapter(path));
  if (!checked.ok) return { status: "failed", message: `That folder doesn't hold a plan Groundwork can open. ${checked.error.message}` };
  return { status: "ok", value: { path, name: checked.value.propertyNames[0] ?? "" } };
}

/** Asks where to keep a new plan and makes its folder, named after the property. */
export async function chooseNewPlanFolder(propertyName: string, plans: PlanEntry[]): Promise<Outcome<string>> {
  const parent = await chooseFolder("Choose where to keep the new plan");
  if (!parent.ok) return { status: "failed", message: parent.error.message };
  if (parent.value === null) return { status: "cancelled" };
  if (isInsidePlan(parent.value, plans)) {
    return { status: "failed", message: "Choose a place outside your other plans' folders." };
  }
  const folder = await createPlanFolder(parent.value, plainWords(propertyName) || "New plan");
  if (!folder.ok) return { status: "failed", message: folder.error.message };
  return { status: "ok", value: folder.value };
}
