import { useNavigate, useOutletContext } from "react-router";
import { Button } from "@/components/ui/button";
import { PropertyEditor } from "@/features/property/PropertyEditor";
import { planLabel } from "@/lib/storage/planList";
import { useSettingsStore } from "@/stores/settings";
import type { PlanOutletContext } from "./RequirePlanFolder";

/**
 * Onboarding, step 2: create the property (see ROADMAP.md, "First-launch
 * onboarding: pick a plan folder, create your first property"). Reached
 * automatically once a plan folder is chosen but has no property yet — see
 * `RequirePlanFolder`. Also how a new plan starts (docs/plans.md), when
 * there's a plan to go back to instead.
 */
export function OnboardingProperty() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const navigate = useNavigate();
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const previousFolder = useSettingsStore((state) => state.previousPlanFolderPath);
  const plans = useSettingsStore((state) => state.plans);
  const switchPlanFolder = useSettingsStore((state) => state.switchPlanFolder);
  const removeFromPlans = useSettingsStore((state) => state.removeFromPlans);

  const suggestedName = plans.find((plan) => plan.path === planFolder)?.name ?? "";
  const previous = plans.find((plan) => plan.path === previousFolder && plan.path !== planFolder);

  async function goBack() {
    if (!previous || !planFolder) return;
    const switched = await switchPlanFolder(previous.path);
    if (switched.ok) await removeFromPlans(planFolder);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-[560px]">
        <div className="mb-6">
          <h1 className="heading-1">Tell us about your property</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A name is enough to get started — fill in the rest now or later, and change
            any of it whenever you like.
          </p>
        </div>
        <PropertyEditor
          adapter={adapter}
          initialProperty={null}
          fields="essentials"
          suggestedName={suggestedName}
          onSaved={() => navigate("/", { replace: true })}
        />
        {previous && (
          <Button variant="link" className="mt-4 h-auto p-0" onClick={() => void goBack()}>
            Back to {planLabel(previous)}
          </Button>
        )}
      </div>
    </main>
  );
}
