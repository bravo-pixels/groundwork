import { useUnsavedChanges } from "@/components/useUnsavedChanges";
import { useId, useState } from "react";
import { PlanDateInput } from "@/components/PlanDateInput";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { planDateError, today } from "@/features/actions/monitoring";
import type { PlaceInfo } from "@/features/photos/photoList";
import type { FieldNote } from "@/lib/schema/notes";
import type { Place } from "@/lib/schema/photo";
import type { PlanDate } from "@/lib/schema/planDate";

export interface NoteFields {
  date: PlanDate | null;
  text: string;
  places: Place[];
}

interface NoteFormProps {
  /** The note being edited, or nothing for a new one (dated today). */
  note?: FieldNote;
  choices: PlaceInfo[];
  submitLabel: string;
  /** Resolves `true` once saved. */
  onSave: (fields: NoteFields) => Promise<boolean>;
  onCancel?: () => void;
}

/**
 * A field note's date, text and places. Places it names that aren't offered
 * here (a removed zone) are kept as they are.
 */
export function NoteForm({ note, choices, submitLabel, onSave, onCancel }: NoteFormProps) {
  const id = useId();
  const [date, setDate] = useState<PlanDate | null>(note ? note.date : today());
  // The date input keeps what's typed; a fresh key gives a new note's form a fresh date.
  const [dateKey, setDateKey] = useState(0);
  const [text, setText] = useState(note?.text ?? "");
  const [places, setPlaces] = useState<Place[]>(note?.places ?? []);
  useUnsavedChanges(text !== (note?.text ?? "") || JSON.stringify(places) !== JSON.stringify(note?.places ?? []));
  const [isSaving, setIsSaving] = useState(false);
  const dateError = planDateError(date);
  const textError = text.trim() === "" ? "Write what you saw." : undefined;
  const [showErrors, setShowErrors] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // Photo dialogs are portalled but React still bubbles their submits here.
    if (event.target !== event.currentTarget) return;
    setShowErrors(true);
    if (dateError || textError) return;
    setIsSaving(true);
    const ok = await onSave({ date, text: text.trim(), places });
    setIsSaving(false);
    if (ok && !note) {
      setText("");
      setPlaces([]);
      setDate(today());
      setDateKey((k) => k + 1);
      setShowErrors(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <fieldset className="grid max-w-md gap-1">
        <legend className="mb-1 text-sm font-medium text-foreground">Date</legend>
        <PlanDateInput
          key={dateKey}
          id={`${id}-date`}
          value={date}
          onChange={setDate}
          invalid={!!dateError}
          describedBy={dateError ? `${id}-date-error` : undefined}
        />
        {dateError && (
          <p id={`${id}-date-error`} role="alert" className="text-sm text-destructive">
            {dateError}
          </p>
        )}
      </fieldset>
      <div className="grid gap-1">
        <label htmlFor={`${id}-text`} className="text-sm font-medium text-foreground">
          What you saw
        </label>
        <Textarea
          id={`${id}-text`}
          rows={3}
          value={text}
          aria-invalid={showErrors && !!textError}
          aria-describedby={showErrors && textError ? `${id}-text-error` : undefined}
          onChange={(event) => setText(event.target.value)}
        />
        {showErrors && textError && (
          <p id={`${id}-text-error`} role="alert" className="text-sm text-destructive">
            {textError}
          </p>
        )}
      </div>
      {choices.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-foreground">Where (optional)</legend>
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
        </fieldset>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
