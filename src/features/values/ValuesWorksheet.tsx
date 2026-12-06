import { useForm, useWatch, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { WrappingInput } from "@/components/ui/wrapping-input";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { RATINGS, RatingSchema, type Rating, type Values } from "@/lib/schema/values";
import { VALUES_WORKSHEET } from "@/lib/schema/valuesWorksheet";
import { usePlanStore } from "@/stores/plan";
import { RATING_LABELS } from "./ratingLabels";


/**
 * The form keeps one entry per worksheet topic (null = not answered yet) and
 * always exactly `otherTopicSlots` write-in rows, like the paper. Saving turns
 * that back into the sparser stored shape (see `toStored`).
 */
const WorksheetFormSchema = z.object({
  ratings: z.record(z.string(), RatingSchema.nullable()),
  others: z.array(
    z
      .object({ label: z.string(), rating: RatingSchema.nullable() })
      .refine((row) => row.rating === null || row.label.trim() !== "", {
        message: "Name this topic, or clear its rating.",
        path: ["label"],
      }),
  ),
});
type WorksheetFormValues = z.infer<typeof WorksheetFormSchema>;

function toForm(values: Values): WorksheetFormValues {
  const ratings: Record<string, Rating | null> = {};
  for (const topic of VALUES_WORKSHEET.topics) {
    ratings[topic.id] = values.ratings[topic.id] ?? null;
  }
  const others = Array.from(
    { length: Math.max(VALUES_WORKSHEET.otherTopicSlots, values.others.length) },
    (_, i) => values.others[i] ?? { label: "", rating: null },
  );
  return { ratings, others };
}

function toStored(form: WorksheetFormValues, saved: Values): Pick<Values, "ratings" | "others"> {
  // Written in worksheet order so values.json reads like the paper. Answers
  // to any topic no longer on the worksheet are kept, after the rest.
  const ratings: Record<string, Rating> = {};
  for (const topic of VALUES_WORKSHEET.topics) {
    const rating = form.ratings[topic.id];
    if (rating) ratings[topic.id] = rating;
  }
  const current = new Set(VALUES_WORKSHEET.topics.map((topic) => topic.id));
  for (const [id, rating] of Object.entries(saved.ratings)) {
    if (!current.has(id)) ratings[id] = rating;
  }
  const others = form.others
    .map((row) => ({ label: row.label.trim(), rating: row.rating }))
    .filter((row) => row.label !== "");
  return { ratings, others };
}

interface ValuesWorksheetProps {
  adapter: StorageAdapter;
  /** The saved answers — read once. Only render this once they have loaded. */
  initialValues: Values;
}

/**
 * Worksheet 1, "My land stewardship values" (EM 9335, p. 8): rate how
 * important each topic is, in the paper's four columns, plus up to four
 * write-in topics. Laid out as the same table the paper prints, with one
 * native radio group per row so arrow keys move across a row's ratings.
 */
export function ValuesWorksheet({ adapter, initialValues }: ValuesWorksheetProps) {
  const saveValues = usePlanStore((state) => state.saveValues);
  const saveStatus = usePlanStore((state) => state.saves.values.status);
  const saveError = usePlanStore((state) => state.saves.values.error);

  const {
    control,
    register,
    setValue,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<WorksheetFormValues>({
    resolver: zodResolver(WorksheetFormSchema),
    defaultValues: toForm(initialValues),
  });

  const ratings = useWatch({ control, name: "ratings" });
  const others = useWatch({ control, name: "others" });
  const answered = VALUES_WORKSHEET.topics.filter((topic) => ratings[topic.id]).length;

  const onSubmit = handleSubmit(async (form) => {
    const saved = usePlanStore.getState().values ?? initialValues;
    await saveValues(adapter, toStored(form, saved));
    const after = usePlanStore.getState();
    if (after.saves.values.status === "saved" && after.values) {
      reset(toForm(after.values)); // saved — this is the new clean baseline
    }
  });

  function clear(path: `ratings.${string}` | `others.${number}.rating`) {
    setValue(path, null, { shouldDirty: true });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <div>
        <h1 className="heading-1">Your stewardship values</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          {VALUES_WORKSHEET.intro} It's a good warm-up for writing your vision statement.
        </p>
      </div>

      <table className="w-full border-collapse text-sm">
        <caption className="pb-3 text-left text-sm text-foreground">
          {VALUES_WORKSHEET.question}{" "}
          <span className="text-muted-foreground">
            {answered} of {VALUES_WORKSHEET.topics.length} answered.
          </span>
        </caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className="py-2 pr-3 text-left font-medium">
              Topic
            </th>
            {RATINGS.map((rating) => (
              <th
                key={rating}
                id={`rating-col-${rating}`}
                scope="col"
                className="w-20 px-1 py-2 text-center text-xs font-medium text-muted-foreground"
              >
                {RATING_LABELS[rating]}
              </th>
            ))}
            <th scope="col" className="w-14">
              <span className="sr-only">Clear</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {VALUES_WORKSHEET.topics.map((topic) => {
            const labelId = `topic-${topic.id}`;
            return (
              <tr key={topic.id} className="border-b border-border">
                <th id={labelId} scope="row" className="py-2 pr-3 text-left font-normal">
                  {topic.label}
                </th>
                {RATINGS.map((rating) => (
                  <RatingCell
                    key={rating}
                    rating={rating}
                    labelledBy={labelId}
                    field={register(`ratings.${topic.id}`)}
                  />
                ))}
                <td className="text-right">
                  {ratings[topic.id] && (
                    <ClearButton topic={topic.label} onClick={() => clear(`ratings.${topic.id}`)} />
                  )}
                </td>
              </tr>
            );
          })}

          {others.map((row, i) => {
            const labelId = `other-topic-${i}`;
            const labelError = errors.others?.[i]?.label?.message;
            return (
              <tr key={i} className="border-b border-border">
                <th scope="row" className="py-1.5 pr-3 text-left font-normal">
                  <WrappingInput
                    id={labelId}
                    aria-label={`Other topic ${i + 1}`}
                    placeholder="Other:"
                    aria-invalid={!!labelError}
                    aria-describedby={labelError ? `${labelId}-error` : undefined}
                    className="min-h-8 py-1"
                    {...register(`others.${i}.label`)}
                  />
                  {labelError && (
                    <p id={`${labelId}-error`} role="alert" className="mt-1 text-xs text-destructive">
                      {labelError}
                    </p>
                  )}
                </th>
                {RATINGS.map((rating) => (
                  <RatingCell
                    key={rating}
                    rating={rating}
                    labelledBy={labelId}
                    field={register(`others.${i}.rating`)}
                  />
                ))}
                <td className="text-right">
                  {row.rating && (
                    <ClearButton
                      topic={row.label.trim() || `other topic ${i + 1}`}
                      onClick={() => clear(`others.${i}.rating`)}
                    />
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="text-xs text-muted-foreground">
        From Worksheet 1, {VALUES_WORKSHEET.source.publication}, page {VALUES_WORKSHEET.source.page}.{" "}
        {VALUES_WORKSHEET.source.credit}.
      </p>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving values…" : "Save values"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your values."
        />
      </div>
    </form>
  );
}

interface RatingCellProps {
  rating: Rating;
  /** The id of the row's topic label — read together with the column heading. */
  labelledBy: string;
  /**
   * `register()`'s result, passed as one prop rather than spread onto this
   * component: React 18 strips a spread `ref` from a function component's
   * props, which would leave the radio unregistered.
   */
  field: UseFormRegisterReturn;
}

function RatingCell({ rating, labelledBy, field }: RatingCellProps) {
  return (
    <td className="px-1 py-2 text-center">
      <input
        type="radio"
        value={rating}
        aria-labelledby={`${labelledBy} rating-col-${rating}`}
        className="size-4 cursor-pointer accent-primary"
        {...field}
      />
    </td>
  );
}

function ClearButton({ topic, onClick }: { topic: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-7 px-2 text-xs text-muted-foreground"
      aria-label={`Clear the rating for ${topic}`}
      onClick={onClick}
    >
      Clear
    </Button>
  );
}
