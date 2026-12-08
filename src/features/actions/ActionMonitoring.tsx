import { useState } from "react";
import { Link } from "react-router";
import { PlanDateInput } from "@/components/PlanDateInput";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PhotoDialog } from "@/features/photos/PhotoDialog";
import { PhotoImage } from "@/features/photos/PhotoImage";
import { comparePair, newPointPath, photoAlt, photoDateLabel, photosAtPoint, pointSummary } from "@/features/photos/photoList";
import { SectionPhotos } from "@/features/photos/SectionPhotos";
import { SeasonChoice } from "@/features/reminders/SeasonChoice";
import type { ActionMonitoring as Monitoring, MonitoringVisit } from "@/lib/schema/actions";
import { place, type Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import { formatPlanDate, type PlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { newVisit, planDateError } from "./monitoring";
import { SELECT_CLASS } from "./actionText";

interface ActionMonitoringProps {
  adapter: StorageAdapter;
  actionId: string;
  monitoring: Monitoring;
  onChange: (monitoring: Monitoring) => void;
  /** The action's zones, which a new photo point made for it looks over. */
  zoneIds: string[];
  /** The project record's actual end date — p. 15's "Date completed". */
  completedOn: PlanDate | null;
}

const fieldLabel = "text-sm font-medium text-foreground";

/**
 * An action's monitoring (template pp. 14–15, docs/goals.md step 3): its
 * before and after, from the photo points it's watched from (docs/photos.md,
 * *Simpler photos*), photo notes, its other photos, and the monitoring log.
 * Which points, the text and the log are part of the action's form and save
 * with it; photos save as they're added, as everywhere. Photo points are made
 * and changed on the Photos page.
 */
export function ActionMonitoring({ adapter, actionId, monitoring, onChange, zoneIds, completedOn }: ActionMonitoringProps) {
  const propertyId = usePlanStore((state) => state.propertyId);
  const library = usePlanStore((state) => state.photos);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const zones = usePlanStore((state) => state.zones);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const actions = usePlanStore((state) => state.actions);
  const notes = usePlanStore((state) => state.notes);
  const [pointToAdd, setPointToAdd] = useState("");
  // The photo open larger, and the point it was opened from: the larger view steps through that point's photos.
  const [open, setOpen] = useState<{ pointId: string; photoId: string } | null>(null);

  if (!propertyId || !library || !photoPoints || !zones || !chosen || !actions || !notes) return null;
  const context = { points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes };

  const set = (changes: Partial<Monitoring>) => onChange({ ...monitoring, ...changes });
  const setVisit = (id: string, changes: Partial<MonitoringVisit>) =>
    set({ log: monitoring.log.map((visit) => (visit.id === id ? { ...visit, ...changes } : visit)) });

  const watched = monitoring.pointIds.flatMap((id) => photoPoints.points.filter((point) => point.id === id));
  const unwatched = photoPoints.points.filter((point) => !monitoring.pointIds.includes(point.id));
  const pairs = watched.map((point) => {
    const atPoint = photosAtPoint(library.photos, point.id);
    return { point, atPoint, shown: comparePair(point, atPoint) };
  });
  const openPhotos = open ? (pairs.find(({ point }) => point.id === open.pointId)?.atPoint ?? []) : [];

  const frame = (photo: Photo | null, label: string, missing: string, point?: PhotoPoint) => (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-medium text-foreground">
        {label}
        {photo && <span className="font-normal text-muted-foreground tabular-nums"> · {photoDateLabel(photo)}</span>}
      </figcaption>
      {photo && point ? (
        <button
          type="button"
          onClick={() => setOpen({ pointId: point.id, photoId: photo.id })}
          aria-label={`Open the ${label.toLowerCase()} photo from ${point.name} larger`}
          className="w-full cursor-zoom-in rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <PhotoImage
            adapter={adapter}
            propertyId={propertyId}
            file={photo.file}
            alt={photoAlt(photo)}
            eager
            className="h-64 w-full rounded-md border border-border bg-muted object-contain"
          />
        </button>
      ) : (
        <div className="flex h-64 items-center justify-center rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          {missing}
        </div>
      )}
    </figure>
  );

  return (
    <section className="flex flex-col gap-6 border-t border-border pt-6" aria-labelledby="action-monitoring-heading">
      <div>
        <h2 id="action-monitoring-heading" className="heading-2">
          Monitoring
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Take a photo before the work starts and another when it's done, from the same spot. Note how things look each
          time you check.
        </p>
      </div>

      <section className="flex flex-col gap-4" aria-labelledby="action-pair-heading">
        <div>
          <h3 id="action-pair-heading" className={fieldLabel}>
            Before and after
          </h3>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            {watched.length === 0
              ? "Before and after come from a photo point: a spot you photograph before the work starts, when it's done, and in later years."
              : watched.length === 1
                ? "From this photo point. Choose which of its photos show here on the point's own page."
                : "From these photo points. The first one prints on the plan's photo monitoring page. Choose which photos show here on each point's own page."}
          </p>
        </div>
        {watched.length === 0 ? (
          <div className="grid gap-6 sm:grid-cols-2">
            {frame(null, "Before", "No photo point yet.")}
            {frame(null, "After", "No photo point yet.")}
          </div>
        ) : (
          <ul className="flex flex-col gap-6">
            {pairs.map(({ point, atPoint, shown }) => (
              <li key={point.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <Link to={`/photos/${point.id}`} className="font-medium underline underline-offset-2">
                    {point.name}
                  </Link>
                  <span className="text-sm text-muted-foreground tabular-nums">{pointSummary(atPoint)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    aria-label={`Stop watching from ${point.name}`}
                    onClick={() => set({ pointIds: monitoring.pointIds.filter((id) => id !== point.id) })}
                  >
                    Remove
                  </Button>
                </div>
                <div className="grid gap-6 sm:grid-cols-2">
                  {frame(shown.from, "Before", "Add the before photo on the point's page.", point)}
                  {frame(shown.to, "After", "Add the after photo on the point's page, when the work is done.", point)}
                </div>
              </li>
            ))}
          </ul>
        )}
        <PhotoDialog
          adapter={adapter}
          propertyId={propertyId}
          photos={openPhotos}
          openId={open?.photoId ?? null}
          onOpenId={(photoId) => setOpen(open && photoId ? { ...open, photoId } : null)}
          context={context}
          readOnly
        />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {unwatched.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="action-add-point" className="text-sm text-foreground">
                Watch from a photo point
              </label>
              <select
                id="action-add-point"
                className={SELECT_CLASS}
                value={pointToAdd}
                onChange={(event) => setPointToAdd(event.target.value)}
              >
                <option value="">Choose a point…</option>
                {unwatched.map((point) => (
                  <option key={point.id} value={point.id}>
                    {point.name}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!pointToAdd}
                onClick={() => {
                  set({ pointIds: [...monitoring.pointIds, pointToAdd] });
                  setPointToAdd("");
                }}
              >
                Add point
              </Button>
            </div>
          )}
          <Link to={newPointPath({ zoneIds, actionId })} className="text-sm underline underline-offset-2">
            {watched.length === 0 ? "Add a photo point on the Photos page" : "Add another photo point on the Photos page"}
          </Link>
        </div>
        <div className="grid gap-1">
          <label htmlFor="action-photo-notes" className={fieldLabel}>
            Photo notes
          </label>
          <Textarea
            id="action-photo-notes"
            rows={2}
            value={monitoring.photoNotes}
            onChange={(event) => set({ photoNotes: event.target.value })}
          />
        </div>
      </section>

      <SectionPhotos
        adapter={adapter}
        place={place.action(actionId)}
        hint="Other photos of this job: the work going on, the materials, anything worth keeping."
      />

      <section className="flex flex-col gap-3" aria-labelledby="action-log-heading">
        <div>
          <h3 id="action-log-heading" className={fieldLabel}>
            Monitoring log
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Date completed: {completedOn ? formatPlanDate(completedOn) : "not in the record yet"}
          </p>
        </div>
        <div className="grid gap-1">
          <label htmlFor="action-monitoring-notes" className={fieldLabel}>
            Notes
          </label>
          <Textarea
            id="action-monitoring-notes"
            rows={2}
            value={monitoring.notes}
            onChange={(event) => set({ notes: event.target.value })}
          />
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => set({ log: [newVisit(), ...monitoring.log] })}
          >
            Add a visit
          </Button>
        </div>
        {monitoring.log.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No visits yet — each time you check on this action, add a visit and note how things look.
          </p>
        ) : (
          <ul className="flex flex-col gap-3" aria-label="Visits, newest first">
            {monitoring.log.map((visit) => {
              const error = planDateError(visit.date);
              const id = `visit-${visit.id}`;
              return (
                <li key={visit.id} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <fieldset className="grid gap-1">
                      <legend className={`${fieldLabel} mb-1`}>Date monitored</legend>
                      <PlanDateInput
                        id={`${id}-date`}
                        value={visit.date}
                        onChange={(date) => setVisit(visit.id, { date })}
                        invalid={!!error}
                        describedBy={error ? `${id}-date-error` : undefined}
                      />
                      {error && (
                        <p id={`${id}-date-error`} role="alert" className="text-sm text-destructive">
                          {error}
                        </p>
                      )}
                    </fieldset>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove the visit${visit.date ? ` of ${formatPlanDate(visit.date)}` : ""}`}
                      onClick={() => set({ log: monitoring.log.filter((other) => other.id !== visit.id) })}
                    >
                      Remove
                    </Button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="grid gap-1">
                      <label htmlFor={`${id}-notes`} className={fieldLabel}>
                        How are things looking?
                      </label>
                      <Textarea
                        id={`${id}-notes`}
                        rows={3}
                        value={visit.notes}
                        onChange={(event) => setVisit(visit.id, { notes: event.target.value })}
                      />
                    </div>
                    <div className="grid gap-1">
                      <label htmlFor={`${id}-follow-up`} className={fieldLabel}>
                        Any maintenance needed?
                      </label>
                      <Textarea
                        id={`${id}-follow-up`}
                        rows={3}
                        value={visit.followUp}
                        onChange={(event) => setVisit(visit.id, { followUp: event.target.value })}
                      />
                      {visit.followUp.trim() !== "" && (
                        <SeasonChoice
                          id={`${id}-remind`}
                          legend="Remind me of it each"
                          value={visit.remindEach}
                          onChange={(remindEach) => setVisit(visit.id, { remindEach })}
                        />
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </section>
  );
}
