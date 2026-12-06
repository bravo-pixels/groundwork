import { ExternalLink } from "@/components/ExternalLink";
import { Button } from "@/components/ui/button";
import type { LinkItem } from "./referenceLinks";

const MARK: Record<string, string> = { program: "from the program", yours: "yours", changed: "you changed this link" };

/** One link: its title (opened outside the app), source, note, where it came from, and Edit. */
export function LinkRow({ item, onEdit, editLabel = "Edit" }: { item: LinkItem; onEdit?: () => void; editLabel?: string }) {
  const mark = item.origin === "yours" ? MARK.yours : item.changed ? MARK.changed : MARK.program;
  return (
    <div className="flex items-start justify-between gap-3 text-sm">
      <div className="min-w-0">
        {item.url ? (
          <ExternalLink href={item.url} className="underline underline-offset-2 hover:text-foreground">
            {item.title}
          </ExternalLink>
        ) : (
          <span className="text-foreground">{item.title}</span>
        )}
        {item.source && <span className="text-muted-foreground"> — {item.source}</span>}
        <span className="ml-2 text-xs text-muted-foreground">({mark})</span>
        {item.note && <p className="whitespace-pre-line text-muted-foreground">{item.note}</p>}
      </div>
      {onEdit && (
        <Button type="button" variant="ghost" size="xs" className="shrink-0 text-muted-foreground" aria-label={`${editLabel}: ${item.title}`} onClick={onEdit}>
          {editLabel}
        </Button>
      )}
    </div>
  );
}
