import type { Assessment, OverallCondition } from "@/lib/schema/assessment";
import type { Condition } from "@/lib/schema/assessmentGuideline";
import { hasFrom, type RowRef } from "./derive";
import { CONDITION_LABELS } from "./labels";
import { ListEditor } from "./ListEditor";
import { itemFrom } from "./listItems";
import { Suggestions } from "./Suggestions";

type SystemAnswer = Assessment["review"]["systems"][string];

interface SystemReviewProps {
  system: { id: string; title: string; prompt: string };
  /** The ratings the paper prints. */
  choices: Condition[];
  value: SystemAnswer;
  onChange: (value: SystemAnswer) => void;
  /** Concerns and "Not sure" answers from the sections this system draws on. */
  suggestions: (RowRef & { notSure?: true })[];
}

/**
 * One system in a review that rates each system on its own (Water Systems'
 * A–G): its condition, and the actions to take for it, with what the
 * worksheet turned up for this system offered to pick from.
 */
export function SystemReview({ system, choices, value, onChange, suggestions }: SystemReviewProps) {
  const headingId = `system-${system.id}`;
  return (
    <section className="flex flex-col gap-3" aria-labelledby={headingId}>
      <h4 id={headingId} className="text-base font-medium">
        {system.title}
      </h4>
      <fieldset>
        <legend className="sr-only">Condition of {system.title.toLowerCase()}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {choices.map((condition: OverallCondition) => (
            <label key={condition} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={`${headingId}-condition`}
                value={condition}
                checked={value.condition === condition}
                onChange={() => onChange({ ...value, condition })}
                className="size-4 accent-primary"
              />
              {CONDITION_LABELS[condition]}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="max-w-prose text-sm text-muted-foreground">{system.prompt}</p>
      <ListEditor
        items={value.actions}
        onChange={(actions) => onChange({ ...value, actions })}
        itemLabel={`${system.title} action`}
        addLabel="Add an action"
        emptyText="No actions listed yet."
      />
      {suggestions.length > 0 && (
        <Suggestions
          title="From your worksheet answers"
          rows={suggestions}
          emptyText=""
          isAdded={(row) => hasFrom(value.actions, row.id)}
          addLabel="Add"
          describe={(row) => ((row as RowRef & { notSure?: true }).notSure ? "not sure" : "")}
          onAdd={(row) => onChange({ ...value, actions: [...value.actions, itemFrom(row.id, row.label)] })}
        />
      )}
    </section>
  );
}
