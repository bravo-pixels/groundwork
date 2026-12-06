import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { RichTextEditor } from "@/components/RichTextEditor";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { SectionPhotos } from "@/features/photos/SectionPhotos";
import { DESCRIPTION_PARTS, type Description } from "@/lib/schema/description";
import { place } from "@/lib/schema/photo";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore, type DescriptionFormValues } from "@/stores/plan";
import { PARTS } from "./descriptionParts";

const DescriptionFormSchema = z.object({
  history: z.string(),
  terrain: z.string(),
  currentUses: z.string(),
  landscapeContext: z.string(),
});

function toForm(description: Description): DescriptionFormValues {
  return {
    history: description.history,
    terrain: description.terrain,
    currentUses: description.currentUses,
    landscapeContext: description.landscapeContext,
  };
}

interface DescriptionEditorProps {
  adapter: StorageAdapter;
  /** The saved description — read once. Only render this once it has loaded. */
  initialDescription: Description;
}

/**
 * The property description (template p. 4): an optional section in four
 * rich-text parts, saved together to description.json.
 */
export function DescriptionEditor({ adapter, initialDescription }: DescriptionEditorProps) {
  const saveDescription = usePlanStore((state) => state.saveDescription);
  const saveStatus = usePlanStore((state) => state.saves.description.status);
  const saveError = usePlanStore((state) => state.saves.description.error);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<DescriptionFormValues>({
    resolver: zodResolver(DescriptionFormSchema),
    defaultValues: toForm(initialDescription),
  });

  const onSubmit = handleSubmit(async (parts) => {
    await saveDescription(adapter, parts);
    if (usePlanStore.getState().saves.description.status === "saved") {
      reset(parts); // saved — this is the new clean baseline
    }
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Property description</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Background on your land, in your own words. This section is optional, but it's good
          context for anyone who reads your plan — advisers, contractors, or family who will
          care for the land after you. Write as much or as little as you like.
        </p>
      </div>

      {DESCRIPTION_PARTS.map((part) => {
        const headingId = `description-${part}-heading`;
        const promptId = `description-${part}-prompt`;
        return (
          <section key={part} className="flex flex-col gap-2">
            <h2 id={headingId} className="heading-2">
              {PARTS[part].heading}
            </h2>
            <p id={promptId} className="max-w-prose text-sm text-muted-foreground">
              {PARTS[part].prompt}
            </p>
            <Controller
              control={control}
              name={part}
              render={({ field }) => (
                <RichTextEditor
                  id={`description-${part}`}
                  ariaLabelledBy={headingId}
                  ariaDescribedBy={promptId}
                  size="short"
                  initialContent={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {part === "history" && (
              <SectionPhotos
                adapter={adapter}
                place={place.description}
                hint="Old photos of the place, and how it looks now. A year is enough for an old print's date."
              />
            )}
          </section>
        );
      })}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving description…" : "Save description"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your property description."
        />
      </div>
    </form>
  );
}
