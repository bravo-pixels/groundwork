import { useUiStore } from "@/stores/ui";

/**
 * Whether sections show how far along they are: the circles in the sidebar
 * and on Overview (docs/overview.md, *Turning them off*). For this computer.
 */
export function ProgressSection() {
  const showProgress = useUiStore((state) => state.showProgress);
  const setShowProgress = useUiStore((state) => state.setShowProgress);

  return (
    <section aria-labelledby="progress-heading" className="flex flex-col gap-4">
      <h2 id="progress-heading" className="heading-2">
        Section progress
      </h2>
      <div className="flex items-start gap-2">
        <input
          id="show-progress"
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          checked={showProgress}
          onChange={(event) => setShowProgress(event.target.checked)}
          aria-describedby="show-progress-hint"
        />
        <div className="flex flex-col gap-1">
          <label htmlFor="show-progress" className="text-sm text-foreground">
            Show each section's progress
          </label>
          <p id="show-progress-hint" className="max-w-prose text-sm text-muted-foreground">
            The progress circles beside each section show how far along it is. They help while you build your plan; once it's
            done, you can turn them off. Your plan isn't changed.
          </p>
        </div>
      </div>
    </section>
  );
}
