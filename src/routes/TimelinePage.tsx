import { TimelineView } from "@/features/timeline/TimelineView";
import { useTimeline } from "@/features/timeline/useTimeline";

/** The timeline (docs/timeline.md). */
export function TimelinePage() {
  const timeline = useTimeline();
  // RequirePlanFolder only renders this route once the plan is ready.
  if (!timeline) return null;
  return <TimelineView timeline={timeline} />;
}
