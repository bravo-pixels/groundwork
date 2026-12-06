import { Link, useOutletContext, useParams } from "react-router";
import { ACTION_STATUS_LABELS } from "@/features/actions/actionLinks";
import { actionDates } from "@/features/actions/actionText";
import { SectionAttachments } from "@/features/attachments/SectionAttachments";
import { ZoneDetails } from "@/features/map/ZoneDetails";
import { acresText, actionsInZone, goalsThroughActions, pointsInZone, zoneCounts, zoneCountsText } from "@/features/map/zoneLinks";
import { NotesHere } from "@/features/notes/NotesHere";
import { newPointPath } from "@/features/photos/photoList";
import { SectionPhotos } from "@/features/photos/SectionPhotos";
import { ZonePhotoPoint } from "@/features/photos/ZonePhotoPoint";
import { place } from "@/lib/schema/photo";
import { usePlanStore } from "@/stores/plan";
import type { PlanOutletContext } from "./RequirePlanFolder";

const link = "text-foreground underline underline-offset-2";

/**
 * One management zone and everything in the plan that names it — its
 * actions, the goals they serve, photo points, photos, field notes and
 * attachments (docs/related-items.md). Each is edited where it lives; the
 * zone itself under Zone details, at the foot of the page.
 */
export function ZonePage() {
  const { adapter } = useOutletContext<PlanOutletContext>();
  const { zoneId } = useParams();
  const propertyId = usePlanStore((state) => state.propertyId);
  const chosen = usePlanStore((state) => state.property?.assessments);
  const zones = usePlanStore((state) => state.zones);
  const actions = usePlanStore((state) => state.actions);
  const goals = usePlanStore((state) => state.goals);
  const photoPoints = usePlanStore((state) => state.photoPoints);
  const photos = usePlanStore((state) => state.photos);
  const notes = usePlanStore((state) => state.notes);
  const attachments = usePlanStore((state) => state.attachments);

  if (!propertyId || !chosen || !zones || !actions || !goals || !photoPoints || !photos || !notes || !attachments) return null;

  const zone = zones.zones.find((candidate) => candidate.id === zoneId);
  if (!zone) {
    return (
      <p className="text-sm text-muted-foreground">
        That zone isn't in your plan.{" "}
        <Link to="/map" className="underline underline-offset-2">
          See Map and zones
        </Link>
        .
      </p>
    );
  }

  const here = place.zone(zone.id);
  const zoneActions = actionsInZone(actions.actions, zone.id);
  const zoneGoals = goalsThroughActions(goals.goals, zoneActions);
  const points = pointsInZone(photoPoints.points, zone.id);
  const counts = zoneCounts(zone.id, {
    actions: actions.actions,
    points: photoPoints.points,
    photos: photos.photos,
    notes: notes.notes,
    attachments: attachments.attachments,
  });
  const context = { points: photoPoints.points, zones: zones.zones, assessments: chosen, actions: actions.actions, notes: notes.notes };
  const namedBy = zoneCountsText(counts);
  const acres = zone.acres === null ? null : acresText(zone.acres);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <p className="text-sm">
          <Link to="/map" className="text-muted-foreground underline underline-offset-2">
            Map and zones
          </Link>
        </p>
        <h1 className="mt-1 heading-1">{zone.name}</h1>
        {acres && <p className="mt-2 text-sm text-muted-foreground tabular-nums">{acres}</p>}
        {zone.description && (
          <p className="mt-2 max-w-prose whitespace-pre-line text-sm text-foreground">{zone.description}</p>
        )}
      </div>

      {!namedBy && (
        <p className="max-w-prose text-sm text-muted-foreground">
          Nothing in the plan names this zone yet. Name it on an action, a photo point, a photo, a field note or an
          attachment, and it shows here.
        </p>
      )}

      {zoneGoals.length > 0 && (
        <section aria-labelledby="zone-goals-heading" className="flex flex-col gap-3">
          <h2 id="zone-goals-heading" className="heading-2">
            Goals
          </h2>
          <p className="text-sm text-muted-foreground">The goals this zone's actions serve.</p>
          <ul className="flex flex-col gap-1.5">
            {zoneGoals.map((goal) => (
              <li key={goal.id} className="text-sm">
                <Link to="/goals" className={link}>
                  {goal.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {zoneActions.length > 0 && (
        <section aria-labelledby="zone-actions-heading" className="flex flex-col gap-3">
          <h2 id="zone-actions-heading" className="heading-2">
            Actions
          </h2>
          <ul className="flex flex-col gap-1.5">
            {zoneActions.map((action) => (
              <li key={action.id} className="text-sm">
                <Link to={`/actions/${action.id}`} className={link}>
                  {action.title}
                </Link>
                <span className="text-muted-foreground">
                  {" — "}
                  {[ACTION_STATUS_LABELS[action.status], actionDates(action)].filter(Boolean).join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="zone-points-heading" className="flex flex-col gap-4">
        <div>
          <h2 id="zone-points-heading" className="heading-2">
            Photo points
          </h2>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">
            Spots you photograph again and again, each with its own timeline. They're made and changed on the Photos
            page.
          </p>
        </div>
        {points.length > 0 && (
          <div className="flex flex-col gap-8">
            {points.map((point) => (
              <ZonePhotoPoint
                key={point.id}
                adapter={adapter}
                propertyId={propertyId}
                point={point}
                photos={photos.photos}
                context={context}
              />
            ))}
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {points.length === 0 && "No photo points in this zone yet. "}
          <Link to={newPointPath({ zoneIds: [zone.id], actionId: null })} className="text-foreground underline underline-offset-2">
            Add {points.length === 0 ? "one" : "another"} on the Photos page
          </Link>
        </p>
      </section>

      <SectionPhotos adapter={adapter} place={here} level={2} />
      <NotesHere at={here} level={2} />
      <SectionAttachments adapter={adapter} place={here} placeName={zone.name} level={2} />

      <section aria-labelledby="zone-details-heading" className="flex flex-col gap-4">
        <h2 id="zone-details-heading" className="heading-2">
          Zone details
        </h2>
        <ZoneDetails key={zone.id} adapter={adapter} zone={zone} zones={zones} namedBy={namedBy} />
      </section>
    </div>
  );
}
