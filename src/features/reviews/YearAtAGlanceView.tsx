import { Link } from "react-router";
import { dollars } from "@/features/actions/actionText";
import type { Action } from "@/lib/schema/actions";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { YearAtAGlance } from "./reviewRules";

function ActionLinks({ actions }: { actions: Action[] }) {
  return actions.map((action, index) => (
    <span key={action.id}>
      {index > 0 && "; "}
      <Link to={`/actions/${action.id}`} className="underline underline-offset-2 hover:text-foreground">
        {action.title}
      </Link>
    </span>
  ));
}

/** The year at a glance on screen — each line links to its project. Nothing here is typed. */
export function YearAtAGlanceView({ glance }: { glance: YearAtAGlance }) {
  const visitedProjects = [...new Map(glance.visits.map(({ action }) => [action.id, action])).values()];
  const row = "grid gap-1 sm:grid-cols-[11rem_1fr]";
  const term = "text-sm text-muted-foreground";
  const value = "text-sm text-foreground";
  return (
    <dl className="flex flex-col gap-3">
      <div className={row}>
        <dt className={term}>Projects finished</dt>
        <dd className={value}>
          {glance.finished.length === 0 ? (
            "None"
          ) : (
            <>
              <ActionLinks actions={glance.finished} />
              <span className="block text-muted-foreground">
                Spent {dollars(glance.spent)}
                {glance.budgeted !== null && ` against budgets of ${dollars(glance.budgeted)}`}
              </span>
            </>
          )}
        </dd>
      </div>
      <div className={row}>
        <dt className={term}>Projects started</dt>
        <dd className={value}>{glance.started.length === 0 ? "None" : <ActionLinks actions={glance.started} />}</dd>
      </div>
      <div className={row}>
        <dt className={term}>Still in progress</dt>
        <dd className={value}>{glance.inProgress.length === 0 ? "None" : <ActionLinks actions={glance.inProgress} />}</dd>
      </div>
      <div className={row}>
        <dt className={term}>Monitoring visits</dt>
        <dd className={value}>
          {glance.visits.length === 0 ? (
            "None"
          ) : (
            <>
              {glance.visits.length} — <ActionLinks actions={visitedProjects} />
            </>
          )}
        </dd>
      </div>
      <div className={row}>
        <dt className={term}>Photos taken</dt>
        <dd className={value}>
          {glance.photosTaken === 0
            ? "None"
            : `${glance.photosTaken}${glance.pointsVisited ? ` · ${glance.pointsVisited} photo point${glance.pointsVisited === 1 ? "" : "s"} revisited` : ""}`}
        </dd>
      </div>
      <div className={row}>
        <dt className={term}>Field notes</dt>
        <dd className={value}>
          {glance.notes.length === 0 ? (
            "None"
          ) : (
            <ul className="flex flex-col gap-1">
              {glance.notes.map((note) => (
                <li key={note.id} className="line-clamp-2">
                  <Link
                    to={`/notes?note=${note.id}`}
                    className="text-muted-foreground tabular-nums underline underline-offset-2 hover:text-foreground"
                  >
                    {note.date ? formatPlanDate(note.date) : "Date not known"}
                  </Link>
                  {" — "}
                  {note.text}
                </li>
              ))}
              <li>
                <Link to="/notes" className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
                  All field notes
                </Link>
              </li>
            </ul>
          )}
        </dd>
      </div>
    </dl>
  );
}
