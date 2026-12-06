import { useUnsavedChanges } from "@/components/useUnsavedChanges";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { PlanDateInput } from "@/components/PlanDateInput";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { firstErrorMessage } from "@/lib/formErrors";
import { PlaceSchema, type Photo } from "@/lib/schema/photo";
import { PlanDateSchema } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { placeChoices, placeInfo, type PlaceContext } from "./photoList";
import { tagsWithPhotos, withTag } from "./photoTags";
import { TagInput } from "./TagInput";

const PhotoFormSchema = z.object({
  takenOn: PlanDateSchema.nullable(),
  caption: z.string(),
  places: z.array(PlaceSchema),
  tags: z.array(z.string()),
});
type PhotoFormValues = z.infer<typeof PhotoFormSchema>;

interface PhotoEditFormProps {
  adapter: StorageAdapter;
  photo: Photo;
  context: PlaceContext;
  onDone: () => void;
}

/**
 * A photo's date, caption and places. The date can be as rough as a year,
 * for an old print. Places this version of the app can't show (a removed
 * zone, a kind of place from a newer version) are kept as they are.
 */
export function PhotoEditForm({ adapter, photo, context, onDone }: PhotoEditFormProps) {
  const updatePhoto = usePlanStore((state) => state.updatePhoto);
  const [error, setError] = useState<string | null>(null);
  const [tagDraft, setTagDraft] = useState("");
  const allTags = tagsWithPhotos(usePlanStore((state) => state.photos?.photos) ?? []);
  const choices = placeChoices(context);
  const hidden = photo.places.filter((place) => !placeInfo(place, context));

  const {
    control,
    register,
    handleSubmit,
    formState: { isDirty, isSubmitting },
  } = useForm<PhotoFormValues>({
    resolver: zodResolver(PhotoFormSchema),
    defaultValues: {
      takenOn: photo.takenOn,
      caption: photo.caption,
      places: photo.places.filter((place) => placeInfo(place, context)),
      tags: photo.tags,
    },
  });
  const changed = isDirty || tagDraft.trim() !== "";
  useUnsavedChanges(changed);

  const onSubmit = handleSubmit(async (values) => {
    // A tag typed but not added with Return is still meant.
    const tags = withTag(values.tags, tagDraft);
    const saved = await updatePhoto(adapter, photo.id, { ...values, tags, places: [...values.places, ...hidden] });
    if (saved) onDone();
    else setError(`${usePlanStore.getState().saves.photos.error?.message ?? "Couldn't save the photo's details."} Try again.`);
  });

  return (
    <form
      onSubmit={(event) => {
        // The dialog is portalled, but React still bubbles its submit to any form the photos sit in
        // (a section page); keep it to this one.
        event.stopPropagation();
        void onSubmit(event);
      }}
      className="flex flex-col gap-5"
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-foreground">When it was taken</legend>
        <p id="photo-date-hint" className="text-xs text-muted-foreground">
          As exactly as you know it. A year is enough for an old print; leave it empty if you don't know.
        </p>
        <Controller
          control={control}
          name="takenOn"
          render={({ field, fieldState }) => (
            <>
              <PlanDateInput
                id="photo-date"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={fieldState.invalid}
                describedBy={fieldState.error ? "photo-date-hint photo-date-error" : "photo-date-hint"}
              />
              {fieldState.invalid && (
                <p id="photo-date-error" role="alert" className="text-sm text-destructive">
                  {firstErrorMessage(fieldState.error) ?? "Enter a valid date."}
                </p>
              )}
            </>
          )}
        />
      </fieldset>

      <div className="grid gap-1">
        <Label htmlFor="photo-caption">Caption</Label>
        <Textarea id="photo-caption" rows={2} {...register("caption")} />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-foreground">Where it belongs in your plan</legend>
        <Controller
          control={control}
          name="places"
          render={({ field }) => (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {choices.map((choice) => {
                const id = `photo-place-${choice.place.replace(/[^a-z0-9-]/gi, "-")}`;
                const checked = field.value.includes(choice.place);
                return (
                  <li key={choice.place} className="flex items-center gap-2">
                    <input
                      id={id}
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={checked}
                      onChange={() =>
                        field.onChange(
                          checked ? field.value.filter((place) => place !== choice.place) : [...field.value, choice.place],
                        )
                      }
                    />
                    <label htmlFor={id} className="text-sm text-foreground">
                      {choice.label}
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        />
      </fieldset>

      <div className="grid gap-1">
        <Label htmlFor="photo-tags">Tags</Label>
        <p id="photo-tags-hint" className="text-xs text-muted-foreground">
          Words to find it by, such as wildlife, erosion or old prints. Press Return after each.
        </p>
        <Controller
          control={control}
          name="tags"
          render={({ field }) => (
            <TagInput
              id="photo-tags"
              value={field.value}
              onChange={field.onChange}
              draft={tagDraft}
              onDraft={setTagDraft}
              all={allTags}
              describedBy="photo-tags-hint"
            />
          )}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!changed || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save photo details"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
