import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronRight, ListChecks, Printer } from "lucide-react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useOutletContext } from "react-router";
import { printLinkFor } from "@/features/export/printSections";
import { PlanNeedsUpdate } from "@/features/plans/PlanNeedsUpdate";
import type { SectionProgress, Status } from "@/features/overview/progress";
import { StatusMarker } from "@/features/overview/StatusMarker";
import { useReminders } from "@/features/reminders/useReminders";
import { usePlanProgress } from "@/features/overview/usePlanProgress";
import { BackButton } from "@/components/BackButton";
import { Logo } from "@/components/Logo";
import { UnsavedChangesGuard } from "@/components/UnsavedChangesGuard";
import { Button } from "@/components/ui/button";
import { guideline } from "@/lib/schema/guidelines";
import { cn } from "@/lib/utils";
import { planLabel } from "@/lib/storage/planList";
import { newerVersionReason } from "@/lib/storage/ReadOnlyAdapter";
import { APP_VERSION } from "@/lib/version";
import { usePlanStore } from "@/stores/plan";
import { useUiStore } from "@/stores/ui";
import { orderedNav, type NavGroup } from "@/lib/navigation";
import { useSettingsStore } from "@/stores/settings";
import { useUpdatesStore } from "@/stores/updates";
import type { PlanOutletContext } from "./RequirePlanFolder";

const FOLD_KEY = "groundwork:nav-open";

/** The groups left open on this computer — a per-viewer convenience, not part of the plan. */
function rememberedOpen(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(FOLD_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

const headingClass = "text-[0.68rem] font-medium tracking-normal text-muted-foreground uppercase";

/** One marker for a closed group: done when all its entries are, not started when none are. */
function combinedStatus(statuses: Status[]): Status | null {
  if (statuses.length === 0) return null;
  if (statuses.every((s) => s === "done")) return "done";
  if (statuses.every((s) => s === "not-started")) return "not-started";
  return "started";
}

/** A section's name with its status marker, if it has one. */
function Label({ label, progress }: { label: ReactNode; progress: SectionProgress | undefined }) {
  return (
    <span className="flex items-center justify-between gap-2">
      {label}
      {progress && <StatusMarker status={progress.status} />}
    </span>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "block rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted",
    isActive && "bg-accent text-accent-foreground hover:bg-accent",
  );

/**
 * Navigation shell. Overview, then the plan's five parts as ROADMAP names them
 * — Your property, Your vision, Resource assessments, Your plan, Monitoring —
 * and Records, each a dropdown under its title (docs/sidebar.md, *Every group
 * folds*). Under Resource assessments, *Choose assessments*, then one entry per
 * guideline chosen for this property. Entries show whether they're started or
 * done, by Overview's rules (docs/overview.md); those that are never "done"
 * have no marker.
 */
export function AppShell() {
  const newerVersion = usePlanStore((state) => state.newerVersion);
  const context = useOutletContext<PlanOutletContext>();
  const chosen = usePlanStore((state) => state.property?.assessments) ?? [];
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const openPlan = useSettingsStore((state) => state.plans.find((plan) => plan.path === planFolder));
  const planName = openPlan ? planLabel(openPlan) : null;
  const progress = usePlanProgress();
  // Due reminders show on Overview; the count says so from any page (docs/reminders.md).
  const reminderCount = useReminders()?.length ?? 0;
  const { pathname } = useLocation();
  const printLink = printLinkFor(pathname, chosen);
  const navRef = useRef<HTMLElement>(null);
  const navOrder = useUiStore((state) => state.navOrder);
  const groups = orderedNav(navOrder);
  const [openGroups, setOpenGroups] = useState<string[]>(rememberedOpen);
  // Groups closed by hand while on one of their pages stay closed there, whatever else is opened
  // or closed meanwhile. Forgotten once you move to another page.
  const [closedHere, setClosedHere] = useState<{ path: string; ids: string[] }>({ path: "", ids: [] });
  const closedOnThisPage = (group: NavGroup) => closedHere.path === pathname && closedHere.ids.includes(group.id);
  const itemsOf = (group: NavGroup): NavGroup["items"] =>
    group.id === "assessments"
      ? [
          ...group.items,
          ...chosen.map((id) => ({ to: `/assessments/${id}`, label: guideline(id).shortTitle, status: true })),
        ]
      : group.items;
  const onPageOf = (group: NavGroup) =>
    itemsOf(group).some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`));
  /** Open when you've opened it, or — so you can see where you are — when you're on one of its pages. */
  const isOpen = (group: NavGroup) =>
    openGroups.includes(group.id) || (onPageOf(group) && !closedOnThisPage(group));
  function toggleGroup(group: NavGroup) {
    const closing = isOpen(group);
    const next = closing ? openGroups.filter((g) => g !== group.id) : [...openGroups, group.id];
    setOpenGroups(next);
    // Only this group's own toggle changes whether it stays closed here.
    const ids = closedHere.path === pathname ? closedHere.ids.filter((id) => id !== group.id) : [];
    setClosedHere({ path: pathname, ids: closing ? [...ids, group.id] : ids });
    try {
      localStorage.setItem(FOLD_KEY, JSON.stringify(next));
    } catch {
      // Not remembered this time; it still opens and closes.
    }
  }
  // The page you're on stays in view in a long sidebar.
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest" });
  }, [pathname]);
  const newVersion = useUpdatesStore((state) => state.update?.version);
  const statusOf = (to: string) =>
    [...(progress?.sections ?? []), ...(progress?.assessments ?? [])].find((s) => s.to === to);

  return (
    <div className="flex min-h-screen bg-background">
      <nav
        aria-label="Plan sections"
        // pt-10 clears TitleBar (28px) with room to spare — it's
        // fixed/opaque, so content starting above that would render
        // partly hidden underneath it, not just visually crowded.
        // Fixed to the window, scrolling on its own when it's taller (docs/sidebar.md).
        ref={navRef}
        className="sticky top-0 h-screen w-64 shrink-0 overflow-y-auto border-r border-border px-4 pt-10 pb-8"
      >
        {/* The logo carries the app's name, so there's no separate title. */}
        <Logo size={112} label="Groundwork" className="mx-auto" />
        {planName && (
          <p title={planName} className="mt-3 truncate px-2 text-center text-sm text-muted-foreground">
            {planName}
          </p>
        )}
        <ul className="mt-6 flex flex-col gap-2">
          <li>
            <NavLink to="/" end className={linkClass}>
              <span className="flex items-center justify-between gap-2">
                Overview
                {reminderCount > 0 && (
                  <>
                    <span aria-hidden className="text-xs text-muted-foreground">
                      {reminderCount} {reminderCount === 1 ? "reminder" : "reminders"}
                    </span>
                    <span className="sr-only">
                      {" "}
                      ({reminderCount} {reminderCount === 1 ? "reminder" : "reminders"})
                    </span>
                  </>
                )}
              </span>
            </NavLink>
          </li>
          {groups.map((group) => {
            const items = itemsOf(group);
            const headingId = `nav-${group.id}`;
            const listId = `nav-${group.id}-list`;
            const open = isOpen(group);
            const combined = open
              ? null
              : combinedStatus(
                  items.flatMap((item) => {
                    const status = item.status ? statusOf(item.to)?.status : undefined;
                    return status ? [status] : [];
                  }),
                );
            return (
              <li
                key={group.id}
                // An open group is framed and lightly shaded, so several open at once stay apart (docs/sidebar.md). The border is
                // there when closed too, unseen, and the negative margin keeps titles in line with Overview.
                className={cn(
                  "-mx-1 flex flex-col gap-1 rounded-md border p-1",
                  open && items.length > 0 ? "border-border bg-muted/50" : "border-transparent",
                )}
              >
                {/* The whole title row shows or hides the group's pages; titles are never pages. */}
                <button
                  id={headingId}
                  type="button"
                  aria-expanded={open}
                  aria-controls={listId}
                  onClick={() => toggleGroup(group)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-1.5 text-left hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="flex items-center gap-1.5">
                    <ChevronRight
                      aria-hidden="true"
                      className={cn("size-3.5 shrink-0 text-muted-foreground", open && "rotate-90")}
                    />
                    <span className={headingClass}>{group.title}</span>
                  </span>
                  {combined && <StatusMarker status={combined} />}
                </button>
                {open && items.length > 0 && (
                  <ul id={listId} aria-labelledby={headingId} className="flex flex-col gap-0.5">
                    {items.map((item, index) => {
                      // The managing page gets a checklist icon, and a hairline below it when pages follow.
                      // Muted, except on the highlight, where it takes the highlight's text colour (dark mode lost it).
                      const label = (isActive: boolean) =>
                        item.manages ? (
                          <span className="flex items-center gap-2">
                            <ListChecks
                              aria-hidden="true"
                              className={cn("size-4 shrink-0", isActive ? "text-current" : "text-muted-foreground")}
                            />
                            {item.label}
                          </span>
                        ) : (
                          item.label
                        );
                      return (
                        <li
                          key={item.to}
                          className={cn(item.manages && index < items.length - 1 && "mb-1 border-b border-border pb-1")}
                        >
                          <NavLink
                            to={item.to}
                            end={item.manages}
                            className={({ isActive }) => cn(linkClass({ isActive }), "py-1.5")}
                          >
                            {({ isActive }) =>
                              item.status ? (
                                <Label label={label(isActive)} progress={statusOf(item.to)} />
                              ) : (
                                label(isActive)
                              )
                            }
                          </NavLink>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <NavLink to="/settings" className={({ isActive }) => cn(linkClass({ isActive }), "mt-5")}>
          Settings
        </NavLink>
        <NavLink to="/help" className={linkClass}>
          Help
        </NavLink>
        <p className="mt-6 px-2 text-xs text-muted-foreground">
          Version {APP_VERSION}
          {import.meta.env.DEV && " (dev)"}
        </p>
        {newVersion && (
          <Link to={{ pathname: "/settings", hash: "updates" }} className="mt-1 block px-2 text-xs text-foreground underline underline-offset-2">
            Version {newVersion} is available
          </Link>
        )}
      </nav>

      <main className="flex-1 px-8 pt-10 pb-8">
        <div className="mx-auto max-w-[720px]">
          <div className="-mt-2 mb-4 flex min-h-8 items-center justify-between gap-3">
            <BackButton />
            {printLink && (
              // A button, not a quiet link — printing is how the plan becomes the binder. No shadow, per design-notes.
              <Button asChild variant="outline" size="sm" className="ml-auto shadow-none">
                <Link to={printLink.to}>
                  <Printer aria-hidden="true" />
                  {printLink.label}
                </Link>
              </Button>
            )}
          </div>
          {newerVersion && (
            <p role="status" className="mb-6 rounded-md border border-border bg-muted px-4 py-3 text-sm text-foreground">
              {newerVersionReason(newerVersion, APP_VERSION)} You can read the plan here until then.
            </p>
          )}
          {context.updatePlan && <PlanNeedsUpdate updatePlan={context.updatePlan} />}
          {/* Back returns to where the page was scrolled; a new page starts at its top. */}
          <ScrollRestoration />
          <Outlet context={context} />
        </div>
      </main>
      <UnsavedChangesGuard />
    </div>
  );
}
