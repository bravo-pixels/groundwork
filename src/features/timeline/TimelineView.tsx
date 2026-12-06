import { Bell } from "lucide-react";
import { Link } from "react-router";
import { AddToCalendar } from "@/features/calendar/AddToCalendar";
import { hasReminder } from "@/features/reminders/reminderRules";
import { isEmpty, type ActionRow, type Timeline, type TimelineRow } from "./timelineRules";
import { LearnMore } from "@/features/help/LearnMore";

const linkClass = "text-foreground underline-offset-2 hover:underline";

/** Marks a row with a reminder set (docs/reminders.md). */
function ReminderBell() {
  return (
    <>
      <Bell aria-hidden className="ml-1.5 inline size-3.5 align-[-0.125em] text-muted-foreground" />
      <span className="sr-only"> (reminder on)</span>
    </>
  );
}

function Row({ row }: { row: TimelineRow }) {
  if (row.kind === "review") {
    return (
      <li className="flex items-start justify-between gap-4 py-2">
        <span className="min-w-0">
          <Link to={`/review/${row.year}`} className={linkClass}>
            Annual review of {row.year}
          </Link>
          <span className="block text-xs text-muted-foreground">
            Due now{row.fullUpdate && " · time for the five-year update"}
          </span>
        </span>
      </li>
    );
  }
  return <ActionLine row={row} />;
}

function ActionLine({ row }: { row: ActionRow }) {
  return (
    <li className="flex items-start justify-between gap-4 py-2">
      <span className="min-w-0">
        <Link to={`/actions/${row.action.id}`} className={linkClass}>
          {row.action.title}
        </Link>
        {hasReminder(row.action) && <ReminderBell />}
        {row.details.length > 0 && <span className="block text-xs text-muted-foreground">{row.details.join(" · ")}</span>}
      </span>
    </li>
  );
}

function Group({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`timeline-${id}`}>
      <h2 id={`timeline-${id}`} className="heading-2">
        {title}
      </h2>
      <ul className="divide-y divide-border">{children}</ul>
    </section>
  );
}

/** The timeline page (docs/timeline.md): read-only; each row links to where it's changed. */
export function TimelineView({ timeline }: { timeline: Timeline }) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="heading-1">Timeline</h1>
          <p className="mt-2 max-w-prose text-sm text-muted-foreground">
            What needs doing this season and what's coming, from your priority actions and projects. Dates are changed
            on each action's own page.
            <LearnMore topic="reminders" />
          </p>
        </div>
        <AddToCalendar />
      </header>

      {isEmpty(timeline) && (
        <p className="text-sm text-muted-foreground">
          No priority actions with dates yet.{" "}
          <Link to="/actions" className="text-foreground underline underline-offset-2">
            Give one a start date
          </Link>{" "}
          and it will appear here.
        </p>
      )}

      {timeline.late.length > 0 && (
        <Group id="late" title="Running late">
          {timeline.late.map((row) => (
            <ActionLine key={row.action.id} row={row} />
          ))}
        </Group>
      )}

      {timeline.groups.map((group) => (
        <Group key={group.id} id={group.id} title={group.title}>
          {group.rows.map((row) => (
            <Row key={row.kind === "action" ? row.action.id : `review-${row.year}`} row={row} />
          ))}
        </Group>
      ))}

      {timeline.noDates.length > 0 && (
        <Group id="no-dates" title="No dates yet">
          {timeline.noDates.map((action) => (
            <li key={action.id} className="flex items-start justify-between gap-4 py-2">
              <Link to={`/actions/${action.id}`} className={linkClass}>
                {action.title}
              </Link>
              <Link to={`/actions/${action.id}`} className="shrink-0 text-xs text-muted-foreground underline underline-offset-2">
                Add dates
              </Link>
            </li>
          ))}
        </Group>
      )}

      {timeline.upkeep.length > 0 && (
        <Group id="upkeep" title="Upkeep to keep in mind">
          {timeline.upkeep.map(({ action, visit }) => (
            <li key={action.id} className="py-2">
              <Link to={`/actions/${action.id}`} className={linkClass}>
                {action.title}
              </Link>
              {visit.remindEach.length > 0 && <ReminderBell />}
              <span className="block text-xs whitespace-pre-line text-muted-foreground">{visit.followUp}</span>
            </li>
          ))}
        </Group>
      )}
    </div>
  );
}
