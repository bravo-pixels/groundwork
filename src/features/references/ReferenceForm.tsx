import { useUnsavedChanges } from "@/components/useUnsavedChanges";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Textarea } from "@/components/ui/textarea";
import { SELECT_CLASS } from "@/features/actions/actionText";
import type { Reference, ReferenceSection } from "@/lib/schema/references";

export type ReferenceFields = Pick<Reference, "section" | "title" | "url" | "source" | "note">;

interface ReferenceFormProps {
  reference?: Reference;
  /** Where a new one goes unless changed. */
  section?: ReferenceSection;
  sections: { section: ReferenceSection; title: string }[];
  submitLabel: string;
  onSave: (fields: ReferenceFields) => Promise<boolean>;
  onCancel: () => void;
  extra?: React.ReactNode;
}

function urlError(text: string): string | undefined {
  if (text.trim() === "") return undefined;
  try {
    const url = new URL(text.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? undefined : "Use a web address starting with https://";
  } catch {
    return "That isn't a web address — it should start with https://";
  }
}

/** One of your own references: a title, an address if it has one, its source, a note, and its section. */
export function ReferenceForm({ reference, section, sections, submitLabel, onSave, onCancel, extra }: ReferenceFormProps) {
  const id = useId();
  const [title, setTitle] = useState(reference?.title ?? "");
  const [url, setUrl] = useState(reference?.url ?? "");
  const [source, setSource] = useState(reference?.source ?? "");
  const [note, setNote] = useState(reference?.note ?? "");
  const [where, setWhere] = useState<ReferenceSection>(reference?.section ?? section ?? "general");
  const [showErrors, setShowErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  useUnsavedChanges(
    title !== (reference?.title ?? "") ||
      url !== (reference?.url ?? "") ||
      source !== (reference?.source ?? "") ||
      note !== (reference?.note ?? ""),
  );
  const titleError = title.trim() === "" ? "Give the reference a title." : undefined;
  const addressError = urlError(url);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (titleError || addressError) return;
    setIsSaving(true);
    await onSave({ section: where, title: title.trim(), url: url.trim() || null, source: source.trim(), note: note.trim() });
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <div className="grid gap-1">
        <label htmlFor={`${id}-title`} className="text-sm font-medium text-foreground">
          Title
        </label>
        <WrappingInput id={`${id}-title`} value={title} aria-invalid={showErrors && !!titleError} onChange={(e) => setTitle(e.target.value)} />
        {showErrors && titleError && (
          <p role="alert" className="text-sm text-destructive">
            {titleError}
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={`${id}-url`} className="text-sm text-foreground">
            Web address (optional — a book has none)
          </label>
          <Input id={`${id}-url`} type="url" value={url} aria-invalid={showErrors && !!addressError} onChange={(e) => setUrl(e.target.value)} />
          {showErrors && addressError && (
            <p role="alert" className="text-sm text-destructive">
              {addressError}
            </p>
          )}
        </div>
        <div className="grid gap-1">
          <label htmlFor={`${id}-source`} className="text-sm text-foreground">
            Source
          </label>
          <WrappingInput id={`${id}-source`} value={source} onChange={(e) => setSource(e.target.value)} />
        </div>
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-section`} className="text-sm text-foreground">
          Section
        </label>
        <select id={`${id}-section`} className={SELECT_CLASS} value={where} onChange={(e) => setWhere(e.target.value as ReferenceSection)}>
          {sections.map((s) => (
            <option key={s.section} value={s.section}>
              {s.title}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-note`} className="text-sm text-foreground">
          Note
        </label>
        <Textarea id={`${id}-note`} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {extra}
      </div>
    </form>
  );
}
