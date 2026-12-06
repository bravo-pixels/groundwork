import { Link } from "react-router";
import { cn } from "@/lib/utils";
import type { PlanProgress, SectionProgress } from "./progress";
import { useUiStore } from "@/stores/ui";
import { StatusMarker } from "./StatusMarker";

/** Every part of the plan in the paper plan's order, with how far along it is. */
export function PlanSections({ progress }: { progress: PlanProgress }) {
  const showProgress = useUiStore((state) => state.showProgress);
  const row = (section: SectionProgress, nested = false) => (
    <li key={section.to} className={nested ? "ml-6" : undefined}>
      <Link
        to={section.to}
        className="flex items-baseline gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted"
      >
        <StatusMarker status={section.status} className="self-center" />
        {/* Nested rows are indented 1.5rem, so their label column is that much narrower — the details line up. */}
        <span className={cn("shrink-0 text-foreground", nested ? "w-[9.5rem]" : "w-44")}>{section.label}</span>
        <span className="text-muted-foreground">{section.detail}</span>
      </Link>
    </li>
  );

  return (
    <section aria-labelledby="overview-plan" className="flex flex-col gap-2">
      <div className="heading-row flex items-baseline justify-between gap-4">
        <h2 id="overview-plan" className="heading-2">
          Your plan
        </h2>
        {showProgress && progress.continueTo && (
          <Link to={progress.continueTo.to} className="text-sm underline underline-offset-2">
            Continue: {progress.continueTo.label}
          </Link>
        )}
      </div>
      <ul className="flex flex-col">
        {progress.sections.map((section) => [
          row(section),
          ...(section.to === "/assessments" ? progress.assessments.map((a) => row(a, true)) : []),
        ])}
      </ul>
    </section>
  );
}
