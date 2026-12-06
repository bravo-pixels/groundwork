import { FolderOpen } from "lucide-react";
import { useNavigate } from "react-router";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { RestoreFromBackup } from "@/features/backup/RestoreFromBackup";
import { fileManagerName } from "@/lib/platform";
import { useSettingsStore } from "@/stores/settings";

/**
 * First-launch onboarding: the user picks a plan folder before they can see
 * anything else. No sidebar, no other chrome — there's nothing to navigate
 * to yet (see ROADMAP.md's Vision walking-skeleton item).
 */
export function Onboarding() {
  const navigate = useNavigate();
  const chooseAndRememberPlanFolder = useSettingsStore(
    (state) => state.chooseAndRememberPlanFolder,
  );
  const error = useSettingsStore((state) => state.error);

  async function handleChoose() {
    const chose = await chooseAndRememberPlanFolder();
    if (chose) {
      navigate("/", { replace: true });
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <Logo size={96} />
        <div>
          <h1 className="heading-1">Welcome to Groundwork</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your plan lives in a folder on your computer — one you choose, that you can
            open in {fileManagerName()}, back up, or move like any other folder. Pick where you'd
            like to keep it.
          </p>
        </div>

        <Button onClick={handleChoose} size="lg">
          <FolderOpen aria-hidden="true" />
          Choose your plan folder
        </Button>

        <RestoreFromBackup quiet />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error.message} Try again.
          </p>
        )}
      </div>
    </main>
  );
}
