import { BackupSection } from "@/features/backup/BackupSection";
import { printOptions, printPath } from "@/features/export/printSections";
import { PlansSection } from "@/features/plans/PlansSection";
import { AboutSection } from "@/features/settings/AboutSection";
import { AppearanceSection } from "@/features/settings/AppearanceSection";
import { MenuOrderSection } from "@/features/settings/MenuOrderSection";
import { ProgressSection } from "@/features/settings/ProgressSection";
import { UpdatesSection } from "@/features/settings/UpdatesSection";
import { usePlanStore } from "@/stores/plan";
import { useSettingsStore } from "@/stores/settings";

/** Settings (docs/settings.md). */
export function SettingsPage() {
  const planFolder = useSettingsStore((state) => state.planFolderPath);
  const property = usePlanStore((state) => state.property);

  // RequirePlanFolder only renders this route once the plan is ready.
  if (!planFolder || !property) return null;

  // The whole plan, with the filled-in worksheets: a copy to keep should leave little out.
  const worksheets = printOptions(property.assessments).worksheets.map((option) => option.id);

  return (
    <div className="flex flex-col gap-10">
      <h1 className="heading-1">Settings</h1>
      <AppearanceSection />
      <MenuOrderSection />
      <ProgressSection />
      <PlansSection />
      <BackupSection planFolder={planFolder} propertyName={property.name} readableCopyPath={printPath({ worksheets })} />
      <UpdatesSection />
      <AboutSection />
    </div>
  );
}
