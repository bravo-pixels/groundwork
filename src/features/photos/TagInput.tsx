import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TAG_LENGTH } from "@/lib/schema/photo";
import { tagSuggestions, withoutTag, withTag, type TagCount } from "./photoTags";

interface TagInputProps {
  id: string;
  /** The photo's tags. */
  value: string[];
  onChange: (tags: string[]) => void;
  /** What's typed but not added yet; the form adds it on save. */
  draft: string;
  onDraft: (draft: string) => void;
  /** Every tag in the plan, for suggestions. */
  all: TagCount[];
  describedBy?: string;
  /** What the list of tags is called; "This photo's tags" unless given. */
  listLabel?: string;
}

/**
 * A photo's tags: each with an × to take it off, and a box that adds what's
 * typed on Return (or a comma), suggesting the plan's own tags as you type.
 */
export function TagInput({ id, value, onChange, draft, onDraft, all, describedBy, listLabel = "This photo's tags" }: TagInputProps) {
  const suggestions = tagSuggestions(all, value, draft);

  function add(tag: string) {
    onChange(withTag(value, tag));
    onDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={listLabel}>
          {value.map((tag) => (
            <li key={tag} className="flex items-center gap-1 rounded-md border border-border bg-muted py-0.5 pr-0.5 pl-2 text-sm text-foreground">
              {tag}
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                onClick={() => onChange(withoutTag(value, tag))}
                className="rounded-sm p-0.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        value={draft}
        maxLength={TAG_LENGTH}
        autoComplete="off"
        placeholder="wildlife"
        aria-describedby={describedBy}
        onChange={(event) => {
          const typed = event.target.value;
          // A comma ends a tag, as Return does.
          if (typed.includes(",")) {
            const parts = typed.split(",");
            const rest = parts.pop() ?? "";
            onChange(parts.reduce(withTag, value));
            onDraft(rest);
          } else onDraft(typed);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            // Return adds the tag; it doesn't save the form.
            event.preventDefault();
            add(draft);
          } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
            onChange(value.slice(0, -1));
          }
        }}
      />
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="text-muted-foreground">Your tags:</span>
          {suggestions.map((entry) => (
            <button
              key={entry.key}
              type="button"
              onClick={() => add(entry.tag)}
              className="rounded-md border border-border px-2 py-0.5 text-foreground outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {entry.tag} <span className="text-muted-foreground tabular-nums">· {entry.count}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
