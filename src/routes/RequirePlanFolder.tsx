import { useEffect, useMemo, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { PlanWontOpen } from "@/features/plans/PlanWontOpen";
import { FolderAdapter } from "@/lib/storage/FolderAdapter";
import { needsUpdateReason, newerVersionReason, ReadOnlyAdapter } from "@/lib/storage/ReadOnlyAdapter";
import { APP_VERSION } from "@/lib/version";
import type { StorageAdapter, StorageError } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { useSettingsStore } from "@/stores/settings";

/** Passed down to nested routes via `useOutletContext` once the plan is open. */
export interface PlanOutletContext {
  adapter: StorageAdapter;
  /**
   * Applies the plan's pending migrations with the writable adapter, which
   * the screens otherwise never get (docs/migrations.md). Set once the plan
   * is open.
   */
  updatePlan?: () => Promise<{ ok: true } | { ok: false; error: StorageError }>;
}

const PROPERTY_ONBOARDING_PATH = "/onboarding/property";

/**
 * Gates everything except onboarding behind having a plan folder: redirects
 * to `/onboarding` if none is set yet, opens the plan (see `usePlanStore`)
 * once one is, and only then renders its children — bouncing to
 * `/onboarding/property` instead if the plan folder has no property yet
 * (see `usePlanStore`'s `"needs-property"` status), and back out of it once
 * one exists.
 */
export function RequirePlanFolder() {
  const location = useLocation();
  const settingsStatus = useSettingsStore((state) => state.status);
  const planFolderPath = useSettingsStore((state) => state.planFolderPath);
  const planStatus = usePlanStore((state) => state.status);
  const planError = usePlanStore((state) => state.error);
  const openPlan = usePlanStore((state) => state.openPlan);
  const newerVersion = usePlanStore((state) => state.newerVersion);
  const needsUpdate = usePlanStore((state) => state.pendingMigrations.length > 0);
  const applyMigrations = usePlanStore((state) => state.applyMigrations);

  const adapter = useMemo(
    () => (planFolderPath ? new FolderAdapter(planFolderPath) : null),
    [planFolderPath],
  );
  // What the screens get: read-only if a newer Groundwork has opened this plan (A-04),
  // or while some of its files wait on a migration (docs/migrations.md).
  const planAdapter = useMemo(() => {
    if (!adapter) return adapter;
    if (newerVersion) return new ReadOnlyAdapter(adapter, newerVersionReason(newerVersion, APP_VERSION));
    if (needsUpdate) return new ReadOnlyAdapter(adapter, needsUpdateReason());
    return adapter;
  }, [adapter, newerVersion, needsUpdate]);
  const updatePlan = useMemo(() => (adapter ? () => applyMigrations(adapter) : undefined), [adapter, applyMigrations]);

  // Guards against opening the same plan twice — including React 18
  // StrictMode's double-invoked effects in development.
  const openedFor = useRef<string | null>(null);
  useEffect(() => {
    if (adapter && planFolderPath && openedFor.current !== planFolderPath) {
      openedFor.current = planFolderPath;
      void openPlan(adapter);
    }
  }, [adapter, planFolderPath, openPlan]);

  if (settingsStatus === "loading") {
    return null;
  }

  if (!planFolderPath || !adapter) {
    return <Navigate to="/onboarding" replace />;
  }

  if (planStatus === "error") {
    return <PlanWontOpen error={planError} planFolder={planFolderPath} onRetry={() => void openPlan(adapter)} />;
  }

  if (planStatus === "needs-property") {
    if (location.pathname !== PROPERTY_ONBOARDING_PATH) {
      return <Navigate to={PROPERTY_ONBOARDING_PATH} replace />;
    }
    return <Outlet context={{ adapter: planAdapter ?? adapter } satisfies PlanOutletContext} />;
  }

  if (planStatus !== "ready") {
    return null; // loading
  }

  // A property exists now — don't leave someone stranded on the
  // property-onboarding screen (e.g. after a successful save).
  if (location.pathname === PROPERTY_ONBOARDING_PATH) {
    return <Navigate to="/" replace />;
  }

  return <Outlet context={{ adapter: planAdapter ?? adapter, updatePlan } satisfies PlanOutletContext} />;
}
