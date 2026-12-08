import { useState } from "react";
import { useNavigate } from "react-router";
import { log } from "@/lib/log";
import { isInsidePlan, planLabel } from "@/lib/storage/planList";
import { useSettingsStore } from "@/stores/settings";
import { isoDay } from "./backupNames";
import { chooseRestore, unpackAndCheck, type UnpackedPlan } from "./restorePlan";

/**
 * Restoring a backup (docs/backup.md, docs/plans.md): into a new folder,
 * which joins the list of plans, then asks whether to open it. With no plan
 * open, on the Welcome screen, there's nothing to stay in, so it just opens.
 */
export function useRestore() {
  const navigate = useNavigate();
  const currentFolder = useSettingsStore((state) => state.planFolderPath);
  const plans = useSettingsStore((state) => state.plans);
  const addToPlans = useSettingsStore((state) => state.addToPlans);
  const switchPlanFolder = useSettingsStore((state) => state.switchPlanFolder);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [ready, setReady] = useState<UnpackedPlan | null>(null);

  const current = plans.find((plan) => plan.path === currentFolder);
  const currentLabel = current ? planLabel(current) : "this plan";

  async function open(plan: UnpackedPlan) {
    const switched = await switchPlanFolder(plan.folder);
    if (!switched.ok) {
      log.error("Couldn't open a restored plan.", switched.message);
      setReady(null);
      setError(`Couldn't open the restored plan: ${switched.message} It's in ${plan.folder}.`);
      return;
    }
    navigate("/", { replace: true });
  }

  async function start() {
    setError(null);
    setNotice(null);
    const choice = await chooseRestore();
    if (choice.status === "failed") {
      log.error("Couldn't read the backup chosen to restore.", choice.message);
      return setError(choice.message);
    }
    if (choice.status === "cancelled") return;
    if (isInsidePlan(choice.value.parent, plans)) return setError("Choose a place outside your plans' folders.");

    setBusy(true);
    const unpacked = await unpackAndCheck(choice.value, currentFolder);
    if (unpacked.status !== "ok") {
      setBusy(false);
      if (unpacked.status === "failed") {
        log.error("Couldn't restore a backup.", unpacked.message);
        setError(unpacked.message);
      }
      return;
    }
    const plan = unpacked.value;
    const added = await addToPlans({ path: plan.folder, name: plan.propertyNames[0] ?? "", restoredOn: isoDay() });
    setBusy(false);
    if (!added.ok) {
      log.error("Couldn't add a restored plan to the list of plans.", added.message);
      return setError(`The backup was unpacked into ${plan.folder}, but couldn't be added to your list: ${added.message}`);
    }

    if (currentFolder) setReady(plan);
    else await open(plan);
  }

  function stay() {
    if (ready) setNotice(`${ready.propertyNames.join(", ")} is on your list of plans, ready when you want it.`);
    setReady(null);
  }

  return {
    busy,
    error,
    notice,
    ready,
    currentFolder,
    currentLabel,
    start,
    stay,
    openNow: () => (ready ? open(ready) : Promise.resolve()),
    clearError: () => setError(null),
  };
}

export type Restore = ReturnType<typeof useRestore>;
