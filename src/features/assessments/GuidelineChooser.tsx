import { useState } from "react";
import { Link } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { GUIDELINES } from "@/lib/schema/guidelines";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { progress } from "./derive";
import { LearnMore } from "@/features/help/LearnMore";

interface GuidelineChooserProps {
  adapter: StorageAdapter;
  chosen: GuidelineId[];
  assessments: Record<GuidelineId, Assessment>;
}

/**
 * Which Rural Resource Guidelines apply to this land (EM 9335: "Use any of
 * the guideline topics that are relevant to your land"). A guideline can be
 * chosen once its worksheets are in Groundwork. Un-choosing one hides it
 * but keeps what was saved.
 */
export function GuidelineChooser({ adapter, chosen: initialChosen, assessments }: GuidelineChooserProps) {
  const chooseAssessments = usePlanStore((state) => state.chooseAssessments);
  const saveStatus = usePlanStore((state) => state.saves.choices.status);
  const saveError = usePlanStore((state) => state.saves.choices.error);
  const saved = usePlanStore((state) => state.property?.assessments) ?? initialChosen;

  const [chosen, setChosen] = useState<Set<GuidelineId>>(new Set(initialChosen));
  const [isSaving, setIsSaving] = useState(false);
  // Saved in catalog order, so the sidebar follows the plan template.
  const ordered = GUIDELINES.filter((entry) => chosen.has(entry.id)).map((entry) => entry.id);
  // Which are chosen, not their order: a list saved in another order (the sample plan's, or an early
  // version's) isn't a change, and shouldn't ask "Leave without saving?".
  const savedOrdered = GUIDELINES.filter((entry) => saved.includes(entry.id)).map((entry) => entry.id);
  const isDirty = JSON.stringify(ordered) !== JSON.stringify(savedOrdered);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    await chooseAssessments(adapter, ordered);
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-6">
      <div>
        <h1 className="heading-1">Resource assessments</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Each Land Steward Rural Resource Guideline has worksheets to help you assess one resource on your land
          and how you manage it. Choose the ones that fit your property — you don't need all eight. Each one you
          choose becomes a page of your plan.
          <LearnMore topic="assessments" />
        </p>
      </div>

      <fieldset>
        <legend className="sr-only">Guidelines that apply to your land</legend>
        <ul className="flex flex-col divide-y divide-border rounded-lg border border-border">
          {GUIDELINES.map((entry) => {
            const available = entry.content !== null;
            const isChosen = chosen.has(entry.id);
            const id = `choose-${entry.id}`;
            const counts = entry.content
              ? entry.content.worksheets.map((w) => progress(entry.content!, w.id, assessments[entry.id].answers))
              : [];
            const answered = counts.reduce((sum, c) => sum + c.answered, 0);
            const total = counts.reduce((sum, c) => sum + c.total, 0);
            return (
              <li key={entry.id} className="flex items-start gap-3 px-3 py-3">
                <input
                  id={id}
                  type="checkbox"
                  className="mt-1 size-4 accent-primary"
                  checked={isChosen}
                  disabled={!available}
                  aria-describedby={`${id}-detail`}
                  onChange={(event) => {
                    const next = new Set(chosen);
                    if (event.target.checked) next.add(entry.id);
                    else next.delete(entry.id);
                    setChosen(next);
                  }}
                />
                <div className="flex-1">
                  <label htmlFor={id} className={available ? "font-medium" : "font-medium text-muted-foreground"}>
                    {entry.shortTitle}
                  </label>
                  <p id={`${id}-detail`} className="text-sm text-muted-foreground">
                    {entry.publication}, <cite>{entry.title}</cite>
                    {!available && " — its worksheets aren't in Groundwork yet."}
                    {available && total > 0 && answered > 0 && ` — ${answered} of ${total} worksheet items answered.`}
                  </p>
                </div>
                {available && saved.includes(entry.id) && (
                  <Link
                    to={`/assessments/${entry.id}`}
                    className="text-sm underline underline-offset-2 hover:text-foreground"
                  >
                    Open
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSaving}>
          {isSaving ? "Saving…" : "Save choices"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your choices."
        />
      </div>
    </form>
  );
}
