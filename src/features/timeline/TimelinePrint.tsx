import { formatPlanDate } from "@/lib/schema/planDate";
import { today } from "@/features/actions/monitoring";
import type { Timeline, TimelineRow } from "./timelineRules";

function rowText(row: TimelineRow): { title: string; details: string } {
  if (row.kind === "review") {
    return { title: `Annual review of ${row.year}`, details: row.fullUpdate ? "Due now · time for the five-year update" : "Due now" };
  }
  return { title: row.action.title, details: row.details.join(" · ") };
}

function PrintGroup({ title, rows }: { title: string; rows: { title: string; details: string }[] }) {
  return (
    <section className="mb-4">
      <h3 className="border-b border-border pb-0.5 text-sm font-medium break-after-avoid">{title}</h3>
      <ul>
        {rows.map((row, index) => (
          <li key={index} className="py-1 text-sm break-inside-avoid">
            {row.title}
            {row.details && <span className="block text-xs text-muted-foreground">{row.details}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The timeline on paper (docs/timeline.md, Decision 5): the same groups as on screen. */
export function TimelinePrint({ timeline }: { timeline: Timeline }) {
  const nothing = !timeline.late.length && !timeline.groups.length && !timeline.noDates.length && !timeline.upkeep.length;
  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">As of {formatPlanDate(today())}</p>
      {nothing && <p className="text-sm">No priority actions with dates yet.</p>}
      {timeline.late.length > 0 && <PrintGroup title="Running late" rows={timeline.late.map(rowText)} />}
      {timeline.groups.map((group) => (
        <PrintGroup key={group.id} title={group.title} rows={group.rows.map(rowText)} />
      ))}
      {timeline.noDates.length > 0 && (
        <PrintGroup title="No dates yet" rows={timeline.noDates.map((action) => ({ title: action.title, details: "" }))} />
      )}
      {timeline.upkeep.length > 0 && (
        <PrintGroup
          title="Upkeep to keep in mind"
          rows={timeline.upkeep.map(({ action, visit }) => ({ title: action.title, details: visit.followUp }))}
        />
      )}
    </div>
  );
}
