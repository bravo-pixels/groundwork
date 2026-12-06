import { useUnsavedChanges } from "@/components/useUnsavedChanges";
import { useId, useState } from "react";
import { PlanDateInput } from "@/components/PlanDateInput";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Textarea } from "@/components/ui/textarea";
import { planDateError } from "@/features/actions/monitoring";
import { SELECT_CLASS } from "@/features/actions/actionText";
import { placeChoices, placeInfo, type PlaceContext } from "@/features/photos/photoList";
import { ATTACHMENT_CATEGORIES, ATTACHMENT_CATEGORY_LABELS, type Attachment, type AttachmentCategory } from "@/lib/schema/attachment";
import type { Place } from "@/lib/schema/photo";
import type { PlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";

/**
 * An attachment's title, category, date, notes and places. Places this form
 * doesn't offer (a field note, a removed zone) are kept as they are.
 */
export function AttachmentDetailsForm({
  adapter,
  attachment,
  context,
  onDone,
}: {
  adapter: StorageAdapter;
  attachment: Attachment;
  context: PlaceContext;
  onDone: () => void;
}) {
  const id = useId();
  const updateAttachment = usePlanStore((state) => state.updateAttachment);
  const [title, setTitle] = useState(attachment.title);
  const [category, setCategory] = useState<AttachmentCategory>(attachment.category);
  const [date, setDate] = useState<PlanDate | null>(attachment.date);
  const [notes, setNotes] = useState(attachment.notes);
  const choices = placeChoices(context);
  const offered = new Set(choices.map((c) => c.place));
  const [places, setPlaces] = useState<Place[]>(attachment.places.filter((p) => offered.has(p)));
  const kept = attachment.places.filter((p) => !offered.has(p));
  const [error, setError] = useState<string | null>(null);
  const dateError = planDateError(date);
  useUnsavedChanges(title !== attachment.title || notes !== attachment.notes);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (title.trim() === "") return setError("Give the file a title.");
    if (dateError) return;
    const saved = await updateAttachment(adapter, attachment.id, {
      title: title.trim(),
      category,
      date,
      notes: notes.trim(),
      places: [...places, ...kept],
    });
    if (saved) onDone();
    else setError(`${usePlanStore.getState().saves.attachments.error?.message ?? "Couldn't save the details."} Try again.`);
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <div className="grid gap-1">
        <label htmlFor={`${id}-title`} className="text-sm font-medium text-foreground">
          Title
        </label>
        <WrappingInput id={`${id}-title`} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={`${id}-category`} className="text-sm text-foreground">
            Category
          </label>
          <select id={`${id}-category`} className={SELECT_CLASS} value={category} onChange={(e) => setCategory(e.target.value as AttachmentCategory)}>
            {ATTACHMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {ATTACHMENT_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="grid gap-1">
          <legend className="mb-1 text-sm text-foreground">Date of the document</legend>
          <PlanDateInput id={`${id}-date`} value={date} onChange={setDate} invalid={!!dateError} />
          {dateError && (
            <p role="alert" className="text-sm text-destructive">
              {dateError}
            </p>
          )}
        </fieldset>
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-notes`} className="text-sm text-foreground">
          Notes
        </label>
        <Textarea id={`${id}-notes`} rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      {choices.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Where it belongs in your plan</legend>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {choices.map((choice) => {
              const boxId = `${id}-${choice.place.replace(/[^a-z0-9-]/gi, "-")}`;
              const checked = places.includes(choice.place);
              return (
                <li key={choice.place} className="flex items-center gap-2">
                  <input
                    id={boxId}
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={checked}
                    onChange={() => setPlaces(checked ? places.filter((p) => p !== choice.place) : [...places, choice.place])}
                  />
                  <label htmlFor={boxId} className="text-sm text-foreground">
                    {choice.label}
                  </label>
                </li>
              );
            })}
          </ul>
          {kept.some((p) => placeInfo(p, context)) && (
            <p className="text-xs text-muted-foreground">
              Also on: {kept.map((p) => placeInfo(p, context)?.label).filter(Boolean).join(", ")}
            </p>
          )}
        </fieldset>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Save details</Button>
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
