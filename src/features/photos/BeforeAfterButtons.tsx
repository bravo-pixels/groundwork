import { Button } from "@/components/ui/button";
import type { Photo } from "@/lib/schema/photo";
import { photoAlt, photoDateLabel } from "./photoList";

interface BeforeAfterButtonsProps {
  photo: Photo;
  /** Which of the two this photo is now, whether the user or the app picked it. */
  shownAs: "before" | "after" | null;
  onChoose: (side: "before" | "after") => void;
  /** With one photo there is no after to choose yet. */
  afterDisabled?: boolean;
}

/** Under a photo: the Before and After buttons that choose which two show large. */
export function BeforeAfterButtons({ photo, shownAs, onChoose, afterDisabled }: BeforeAfterButtonsProps) {
  return (
    <div className="mt-1 flex gap-1" role="group" aria-label={`Before or after: ${photoAlt(photo)}, ${photoDateLabel(photo)}`}>
      {(["before", "after"] as const).map((side) => (
        <Button
          key={side}
          type="button"
          variant={shownAs === side ? "secondary" : "ghost"}
          size="xs"
          aria-pressed={shownAs === side}
          disabled={side === "after" && afterDisabled}
          onClick={() => onChoose(side)}
        >
          {side === "before" ? "Before" : "After"}
        </Button>
      ))}
    </div>
  );
}
