import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WrappingInput } from "@/components/ui/wrapping-input";

interface ProgramLinkFields {
  title: string;
  url: string;
}

interface ProgramLinkFormProps {
  title: string;
  url: string | null;
  original: { title: string; url: string | null };
  /** Whether it's changed or retired, so it can be restored. */
  changed: boolean;
  retired: boolean;
  onCorrect: (fields: ProgramLinkFields) => Promise<boolean>;
  onRetire: () => Promise<boolean>;
  onRestore: () => Promise<boolean>;
  onCancel: () => void;
}

/**
 * Correct, retire or restore one of the program's links (docs/margin-objects.md,
 * the user's request). The program's own text is never edited; the change
 * is kept in your plan folder.
 */
export function ProgramLinkForm({ title, url, original, changed, retired, onCorrect, onRetire, onRestore, onCancel }: ProgramLinkFormProps) {
  const id = useId();
  const [newTitle, setNewTitle] = useState(title);
  const [newUrl, setNewUrl] = useState(url ?? "");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (newTitle.trim() === "") return setError("Give the link a title.");
    if (newUrl.trim() !== "") {
      try {
        if (!/^https?:$/.test(new URL(newUrl.trim()).protocol)) throw new Error();
      } catch {
        return setError("That isn't a web address — it should start with https://");
      }
    }
    setError(null);
    await onCorrect({ title: newTitle.trim(), url: newUrl.trim() });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 rounded-md border border-border p-3">
      <p className="text-xs text-muted-foreground">
        From the program: {original.title}
        {original.url && <span className="block break-all">{original.url}</span>}
      </p>
      <div className="grid gap-1">
        <label htmlFor={`${id}-title`} className="text-sm text-foreground">
          Title
        </label>
        <WrappingInput id={`${id}-title`} value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-url`} className="text-sm text-foreground">
          Web address
        </label>
        <Input id={`${id}-url`} type="url" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" size="sm">
          Save correction
        </Button>
        {!retired && (
          <Button type="button" variant="outline" size="sm" onClick={() => void onRetire()}>
            Retire — it no longer works
          </Button>
        )}
        {(changed || retired) && (
          <Button type="button" variant="outline" size="sm" onClick={() => void onRestore()}>
            Restore the original
          </Button>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
