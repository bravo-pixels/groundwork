import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { planLabel, type PlanEntry } from "@/lib/storage/planList";
import { fileManagerName } from "@/lib/platform";
import { revealFile } from "@/lib/tauri/opener";
import { useSettingsStore } from "@/stores/settings";
import { chooseExistingPlan, chooseNewPlanFolder, findMissingPlans } from "./planFolders";
import { StartPlanDialog } from "./StartPlanDialog";
import { LearnMore } from "@/features/help/LearnMore";

const quietButton = "h-auto p-0";

/** Every plan on this computer, and the ways to add one (docs/plans.md, docs/settings.md). */
export function PlansSection() {
  const navigate = useNavigate();
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const plans = useSettingsStore((state) => state.plans);
  const switchPlanFolder = useSettingsStore((state) => state.switchPlanFolder);
  const addToPlans = useSettingsStore((state) => state.addToPlans);
  const removeFromPlans = useSettingsStore((state) => state.removeFromPlans);
  const relocateInPlans = useSettingsStore((state) => state.relocateInPlans);
  const [missing, setMissing] = useState<string[]>([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    void findMissingPlans(plans).then((found) => {
      if (current) setMissing(found);
    });
    return () => {
      current = false;
    };
  }, [plans]);

  async function show(path: string) {
    setError(null);
    const shown = await revealFile(path);
    if (!shown.ok) setError(`Couldn't show it in ${fileManagerName()}: ${shown.message}`);
  }

  async function open(path: string) {
    setError(null);
    const switched = await switchPlanFolder(path);
    if (!switched.ok) return setError(switched.message);
    navigate("/", { replace: true });
  }

  async function remove(path: string) {
    setError(null);
    const removed = await removeFromPlans(path);
    if (!removed.ok) setError(removed.message);
  }

  async function openFolder() {
    setError(null);
    const chosen = await chooseExistingPlan("Open a plan folder", plans);
    if (chosen.status === "failed") return setError(chosen.message);
    if (chosen.status === "cancelled") return;
    if (!plans.some((plan) => plan.path === chosen.value.path)) {
      const added = await addToPlans({ path: chosen.value.path, name: chosen.value.name, restoredOn: null });
      if (!added.ok) return setError(added.message);
    }
    await open(chosen.value.path);
  }

  async function find(plan: PlanEntry) {
    setError(null);
    const others = plans.filter((other) => other.path !== plan.path);
    const chosen = await chooseExistingPlan("Find this plan's folder", others);
    if (chosen.status === "failed") return setError(chosen.message);
    if (chosen.status === "cancelled") return;
    if (others.some((other) => other.path === chosen.value.path)) {
      return setError("That folder is already on your list as another plan.");
    }
    const moved = await relocateInPlans(plan.path, chosen.value.path);
    if (!moved.ok) setError(moved.message);
  }

  async function startPlan(name: string) {
    setStarting(false);
    setError(null);
    const folder = await chooseNewPlanFolder(name, plans);
    if (folder.status === "failed") return setError(folder.message);
    if (folder.status === "cancelled") return;
    const added = await addToPlans({ path: folder.value, name, restoredOn: null });
    if (!added.ok) return setError(added.message);
    await open(folder.value);
  }

  return (
    <section aria-labelledby="plans-heading" className="flex flex-col items-start gap-3">
      <div>
        <h2 id="plans-heading" className="heading-2">
          Your plans
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Each plan is its own folder. Removing one from this list leaves its folder where it is.
          <LearnMore topic="plan-folder" />
        </p>
      </div>

      <ul aria-label="Your plans" className="flex w-full flex-col divide-y divide-border rounded-md border border-border">
        {plans.map((plan) => {
          const isOpen = plan.path === planFolder;
          const isMissing = !isOpen && missing.includes(plan.path);
          const label = planLabel(plan);
          return (
            <li key={plan.path} className="flex flex-col gap-1 px-3 py-2">
              <p className="text-sm text-foreground">
                {label}
                {isOpen && <span className="text-muted-foreground"> (open now)</span>}
                {isMissing && <span className="text-muted-foreground"> (can't be found)</span>}
              </p>
              <p className="text-xs break-words text-muted-foreground">{plan.path}</p>
              <div className="flex flex-wrap gap-x-4">
                {!isOpen && !isMissing && (
                  <Button variant="link" className={quietButton} aria-label={`Open ${label}`} onClick={() => void open(plan.path)}>
                    Open
                  </Button>
                )}
                {isMissing && (
                  <Button variant="link" className={quietButton} aria-label={`Find ${label}`} onClick={() => void find(plan)}>
                    Find it…
                  </Button>
                )}
                {!isMissing && (
                  <Button variant="link" className={quietButton} aria-label={`Show ${label} in ${fileManagerName()}`} onClick={() => void show(plan.path)}>
                    Show in {fileManagerName()}
                  </Button>
                )}
                {!isOpen && (
                  <Button variant="link" className={quietButton} aria-label={`Remove ${label} from this list`} onClick={() => void remove(plan.path)}>
                    Remove from this list
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setStarting(true)}>
          Start a new plan…
        </Button>
        <Button variant="outline" onClick={() => void openFolder()}>
          Open a plan folder…
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm break-words text-destructive">
          {error}
        </p>
      )}

      <StartPlanDialog open={starting} onClose={() => setStarting(false)} onStart={(name) => void startPlan(name)} />
    </section>
  );
}
