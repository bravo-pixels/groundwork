import type { ReactNode } from "react";
import { PrintHeading } from "@/features/export/PrintHeading";
import { PrintField } from "@/features/export/PrintField";
import { WritingLines } from "@/features/export/WritingLines";
import type { Photo } from "@/lib/schema/photo";
import type { PhotoPoint } from "@/lib/schema/photoPoints";
import type { Zone } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { comparePair, timeLabel, timelineStart } from "./photoList";
import { PhotoRows } from "./PhotoRows";
import { PrintedPhoto } from "./PhotosPrint";

interface PhotoPointPrintProps {
  adapter: StorageAdapter;
  propertyId: string;
  /** `null` prints a blank point to fill in by hand. */
  point: PhotoPoint | null;
  /** The point's photos, in timeline order. */
  photos: Photo[];
  zones: Zone[];
}

/**
 * One photo point on paper, in the shape of the template's p. 14 (photo
 * monitoring): how to find the spot, then a before and an after side by
 * side — the pair chosen on screen — then, with more than two, its whole timeline smaller.
 * Where there's no photo yet, a framed space to paste one in.
 */
export function PhotoPointPrint({ adapter, propertyId, point, photos, zones }: PhotoPointPrintProps) {
  const pair = point ? comparePair(point, photos) : { from: null, to: null };
  const start = timelineStart(photos);
  const printed = (photo: Photo, large = false) => (
    <PrintedPhoto
      key={photo.id}
      adapter={adapter}
      propertyId={propertyId}
      photo={photo}
      large={large}
      timeLabel={timeLabel(photo, start)}
    />
  );
  const zoneNames = (point?.zoneIds ?? [])
    .map((id) => zones.find((zone) => zone.id === id)?.name)
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <dl className="space-y-2">
        {!point && <PrintField label="Photo point" />}
        <PrintField label="What marks the spot">{point?.marker}</PrintField>
        <PrintField label="Which way the camera faces">{point?.facing}</PrintField>
        <PrintField label="Zones">{zoneNames}</PrintField>
        {(!point || point.notes) && <PrintField label="Notes">{point?.notes}</PrintField>}
      </dl>

      <PhotoRows
        columns={2}
        items={[
          <Labelled key="before" label="Before">
            {pair.from ? printed(pair.from, true) : <BlankPhoto />}
          </Labelled>,
          <Labelled key="after" label="After">
            {pair.to ? printed(pair.to, true) : <BlankPhoto />}
          </Labelled>,
        ]}
      />

      {photos.length > 2 && <PhotoRows columns={3} heading="All photos from this point" items={photos.map((photo) => printed(photo))} />}
    </>
  );
}

export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="break-inside-avoid space-y-2">
      <PrintHeading>{label}</PrintHeading>
      {children}
    </div>
  );
}

/** Room to paste a photo in, and its date. */
export function BlankPhoto() {
  return (
    <div className="space-y-1">
      <div className="flex h-[3in] items-center justify-center border border-foreground/40 font-sans text-xs text-muted-foreground">
        Insert photo
      </div>
      <p className="font-sans text-xs font-medium">Date taken</p>
      <WritingLines />
    </div>
  );
}
