import { PrintField } from "@/features/export/PrintField";
import { BlankPhoto, Labelled } from "@/features/photos/PhotoPointPrint";
import { PhotoRows } from "@/features/photos/PhotoRows";
import { PrintedPhoto } from "@/features/photos/PhotosPrint";
import type { Action } from "@/lib/schema/actions";
import type { Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { beforeAndAfter, visitsOldestFirst } from "./monitoring";

interface PhotoMonitoringPrintProps {
  adapter: StorageAdapter;
  propertyId: string;
  /** `null` prints a blank sheet to fill in by hand. */
  action: Action | null;
  /** Every photo point in the plan; the action's pair is at the first it's watched from. */
  points: PhotoPoint[];
  /** Every photo in the plan. */
  photos: Photo[];
}

/**
 * Template p. 14, *Project photo monitoring*: the action, the dates of its
 * before and after photos (from its photo point), its photo notes, and the
 * pair large — a framed space to paste a photo in where there isn't one yet.
 */
export function PhotoMonitoringPrint({ adapter, propertyId, action, points, photos }: PhotoMonitoringPrintProps) {
  const { before, after } = action ? beforeAndAfter(action, points, photos) : { before: null, after: null };
  const date = (photo: Photo | null) => (photo?.takenOn ? formatPlanDate(photo.takenOn) : undefined);
  return (
    <>
      <dl className="space-y-2">
        <PrintField label="Action or project to be monitored">{action?.title}</PrintField>
        <PrintField label="Date “before” photo taken">{date(before)}</PrintField>
        <PrintField label="Date of “after” photo">{date(after)}</PrintField>
        <PrintField label="Notes">{action?.monitoring.photoNotes}</PrintField>
      </dl>
      <PhotoRows
        columns={2}
        items={[
          <Labelled key="before" label="Before">
            {before ? <PrintedPhoto adapter={adapter} propertyId={propertyId} photo={before} large /> : <BlankPhoto />}
          </Labelled>,
          <Labelled key="after" label="After">
            {after ? <PrintedPhoto adapter={adapter} propertyId={propertyId} photo={after} large /> : <BlankPhoto />}
          </Labelled>,
        ]}
      />
    </>
  );
}

/** Rows on the printed log: its visits oldest first, then blank rows to write the next ones in. */
const LOG_ROWS = 8;
const MIN_BLANK_ROWS = 3;

/**
 * Template p. 15, *Project monitoring information sheet*: the action, the
 * date it was completed (the project record's actual end date), notes, then
 * the log — oldest visit first, so the blank rows below fill downward.
 */
export function MonitoringSheetPrint({ action }: { action: Action | null }) {
  const visits = action ? visitsOldestFirst(action.monitoring.log) : [];
  const blank = Math.max(MIN_BLANK_ROWS, LOG_ROWS - visits.length);
  const completed = action?.completion.endDate;
  const cell = "border border-foreground/40 px-1.5 py-1 align-top";
  const head = `${cell} text-left font-sans text-[0.65rem] leading-tight font-semibold`;
  return (
    <>
      <dl className="space-y-2">
        <PrintField label="Action or project to be monitored">{action?.title}</PrintField>
        <PrintField label="Date completed">{completed ? formatPlanDate(completed) : undefined}</PrintField>
        <PrintField label="Notes">{action?.monitoring.notes}</PrintField>
      </dl>
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th scope="col" className={`${head} w-[16%]`}>
              Date monitored
            </th>
            <th scope="col" className={`${head} w-[50%]`}>
              Notes
              <span className="block font-normal">How are things looking? Record the progress.</span>
            </th>
            <th scope="col" className={head}>
              Follow-up actions
              <span className="block font-normal">Any maintenance needed?</span>
            </th>
          </tr>
        </thead>
        <tbody className="font-serif">
          {visits.map((visit) => (
            <tr key={visit.id} className="break-inside-avoid">
              <th scope="row" className={`${cell} text-left font-normal`}>
                {visit.date ? formatPlanDate(visit.date) : ""}
              </th>
              <td className={`${cell} whitespace-pre-line`}>{visit.notes}</td>
              <td className={`${cell} whitespace-pre-line`}>{visit.followUp}</td>
            </tr>
          ))}
          {Array.from({ length: blank }, (_, i) => (
            <tr key={`blank-${i}`} aria-hidden="true">
              {Array.from({ length: 3 }, (_, j) => (
                <td key={j} className={`${cell} h-16`} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
