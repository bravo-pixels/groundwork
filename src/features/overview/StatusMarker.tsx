import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui";
import type { Status } from "./progress";

const WORDS: Record<Status, string> = { "not-started": "not started", started: "started", done: "done" };

/**
 * A small circle — empty, half or full — for not started, started and done
 * (docs/overview.md). The state is also given in words for screen readers.
 * Nothing when the person has turned the markers off in Settings, unless
 * `always` (a help topic showing what they look like).
 */
export function StatusMarker({ status, className, always }: { status: Status; className?: string; always?: boolean }) {
  const showProgress = useUiStore((state) => state.showProgress);
  if (!showProgress && !always) return null;
  return (
    <span className={cn("inline-flex shrink-0", status === "not-started" ? "text-muted-foreground" : "text-primary", className)}>
      <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3">
        <circle cx="6" cy="6" r="5" fill={status === "done" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" />
        {status === "started" && <path d="M6 1 A5 5 0 0 1 6 11 Z" fill="currentColor" />}
      </svg>
      <span className="sr-only"> ({WORDS[status]})</span>
    </span>
  );
}
