import { Link } from "react-router";
import { thisSeasonCount } from "@/features/timeline/timelineRules";
import { useTimeline } from "@/features/timeline/useTimeline";

/** A quiet line on Overview pointing to the timeline (docs/timeline.md, Decision 6). Nothing when this season is empty. */
export function ThisSeasonLine() {
  const timeline = useTimeline();
  if (!timeline) return null;
  const { now, late } = thisSeasonCount(timeline);
  if (now === 0) return null;
  return (
    <p className="text-sm text-muted-foreground">
      This season:{" "}
      <Link to="/timeline" className="text-foreground underline underline-offset-2">
        {now} {now === 1 ? "thing" : "things"} on your timeline
      </Link>
      {late > 0 && `, ${late} running late`}.
    </p>
  );
}
