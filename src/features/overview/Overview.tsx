import { RemindersNote } from "@/features/reminders/RemindersNote";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { CoverStrip } from "./CoverStrip";
import { NotesLine } from "./NotesLine";
import { PhotosLine } from "./PhotosLine";
import { PlanRoundup } from "./PlanRoundup";
import { PlanSections } from "./PlanSections";
import { ReviewDueLine } from "./ReviewDueLine";
import { ThisSeasonLine } from "./ThisSeasonLine";
import { usePlanProgress } from "./usePlanProgress";
import { VisionExcerpt } from "./VisionExcerpt";

/**
 * The page Groundwork opens on (docs/overview.md): the cover at a glance,
 * the vision, how far along each part of the plan is, the major goals and
 * the priority actions still to do.
 */
export function Overview({ adapter }: { adapter: StorageAdapter }) {
  const property = usePlanStore((state) => state.property);
  const vision = usePlanStore((state) => state.vision);
  const maps = usePlanStore((state) => state.maps);
  const assessments = usePlanStore((state) => state.assessments);
  const goals = usePlanStore((state) => state.goals);
  const actions = usePlanStore((state) => state.actions);
  const progress = usePlanProgress();

  // RequirePlanFolder only renders this once the plan is ready.
  if (!property || !vision || !maps || !assessments || !goals || !actions || !progress) return null;

  return (
    <div className="flex flex-col gap-10">
      <RemindersNote adapter={adapter} />
      <CoverStrip adapter={adapter} property={property} firstMap={maps.maps[0]} />
      <div className="flex flex-col gap-3">
        <VisionExcerpt html={vision.html} />
        <PhotosLine />
        <NotesLine />
        <ThisSeasonLine />
        <ReviewDueLine />
      </div>
      <PlanSections progress={progress} />
      <PlanRoundup goals={goals.goals} actions={actions.actions} chosen={property.assessments} assessments={assessments} />
    </div>
  );
}
