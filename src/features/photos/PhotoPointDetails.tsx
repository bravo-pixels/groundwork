import { LEAVE_WITHOUT_ASKING } from "@/components/useUnsavedChanges";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SeasonChoice } from "@/features/reminders/SeasonChoice";
import type { PhotoPoint, PhotoPoints } from "@/lib/schema/photoPoints";
import { SEASONS } from "@/lib/schema/planDate";
import type { Zone } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";

const DetailsFormSchema = z.object({
  name: z.string().trim().min(1, "Name this photo point."),
  marker: z.string(),
  facing: z.string(),
  zoneIds: z.array(z.string()),
  notes: z.string(),
  retakeEach: z.array(z.enum(SEASONS)),
});
type DetailsFormValues = z.infer<typeof DetailsFormSchema>;

function toForm(point: PhotoPoint): DetailsFormValues {
  return { name: point.name, marker: point.marker, facing: point.facing, zoneIds: point.zoneIds, notes: point.notes, retakeEach: point.retakeEach };
}

interface PhotoPointDetailsProps {
  adapter: StorageAdapter;
  point: PhotoPoint;
  photoPoints: PhotoPoints;
  zones: Zone[];
  /** How many photos are at the point, for the delete warning. */
  photoCount: number;
}

/** What makes a photo point findable again: its name, its marker, which way the camera faces. */
export function PhotoPointDetails({ adapter, point, photoPoints, zones, photoCount }: PhotoPointDetailsProps) {
  const savePhotoPoints = usePlanStore((state) => state.savePhotoPoints);
  const saveStatus = usePlanStore((state) => state.saves.photoPoints.status);
  const saveError = usePlanStore((state) => state.saves.photoPoints.error);
  const navigate = useNavigate();
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<DetailsFormValues>({
    resolver: zodResolver(DetailsFormSchema),
    defaultValues: toForm(point),
  });

  const onSubmit = handleSubmit(async (values) => {
    const points = photoPoints.points.map((existing) => (existing.id === point.id ? { ...existing, ...values } : existing));
    if (await savePhotoPoints(adapter, points)) reset(values); // saved — this is the new clean baseline
  });

  async function deletePoint() {
    const points = photoPoints.points.filter((existing) => existing.id !== point.id);
    if (await savePhotoPoints(adapter, points)) navigate("/photos", LEAVE_WITHOUT_ASKING);
  }

  const field = (name: "marker" | "facing", label: string, hint: string) => (
    <div className="grid gap-1">
      <Label htmlFor={`point-${name}`}>{label}</Label>
      <p id={`point-${name}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </p>
      <Textarea id={`point-${name}`} rows={2} aria-describedby={`point-${name}-hint`} {...register(name)} />
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div className="grid gap-1">
        <Label htmlFor="point-name">Name</Label>
        <WrappingInput
          id="point-name"
          className="max-w-sm"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "point-name-error" : undefined}
          {...register("name")}
        />
        {errors.name && (
          <p id="point-name-error" role="alert" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>
      {field("marker", "What marks the spot", "The stake you stand at, and what you keep in the frame — so you, or someone else, can find it again.")}
      {field("facing", "Which way the camera faces", "A direction, a landmark, or both: “north, toward the big oak”.")}

      {zones.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Zones it looks over</legend>
          <Controller
            control={control}
            name="zoneIds"
            render={({ field: zoneField }) => (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {zones.map((zone) => {
                  const checked = zoneField.value.includes(zone.id);
                  return (
                    <li key={zone.id} className="flex items-center gap-2">
                      <input
                        id={`point-zone-${zone.id}`}
                        type="checkbox"
                        className="size-4 accent-primary"
                        checked={checked}
                        onChange={() =>
                          zoneField.onChange(
                            checked ? zoneField.value.filter((id) => id !== zone.id) : [...zoneField.value, zone.id],
                          )
                        }
                      />
                      <label htmlFor={`point-zone-${zone.id}`} className="text-sm text-foreground">
                        {zone.name}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          />
        </fieldset>
      )}

      <div className="grid gap-1">
        <Label htmlFor="point-notes">Notes</Label>
        <Textarea id="point-notes" rows={3} {...register("notes")} />
      </div>

      <div className="grid gap-1">
        <Controller
          control={control}
          name="retakeEach"
          render={({ field: seasons }) => (
            <SeasonChoice id="point-retake" legend="Remind me to retake it each" value={seasons.value} onChange={seasons.onChange} />
          )}
        />
        <p className="text-xs text-muted-foreground">
          Photos compare best taken at the same time of year. A photo here dated that season counts as done.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save photo point"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save the photo point."
        />
        <span className="flex-1" />
        {!confirmingDelete && (
          <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(true)}>
            Delete photo point
          </Button>
        )}
      </div>
      {confirmingDelete && (
        <div className="flex flex-col gap-2 rounded-md border border-border p-3">
          <p className="text-sm text-foreground">
            Delete {point.name}?{" "}
            {photoCount === 0
              ? "It has no photos."
              : `Its ${photoCount === 1 ? "photo stays" : `${photoCount} photos stay`} in your plan, under All photos.`}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="destructive" onClick={() => void deletePoint()}>
              Delete photo point
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmingDelete(false)}>
              Keep it
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
