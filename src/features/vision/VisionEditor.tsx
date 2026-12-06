import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { RichTextEditor } from "@/components/RichTextEditor";

const VisionFormSchema = z.object({
  content: z.string(),
});
type VisionFormValues = z.infer<typeof VisionFormSchema>;

interface VisionEditorProps {
  adapter: StorageAdapter;
  /** The vision's current HTML — read once. Only render this once it has loaded. */
  initialHtml: string;
  /** Shown between the introduction and the editor — e.g. the values worksheet summary. */
  aside?: ReactNode;
}

/**
 * The Vision walking-skeleton feature: a single rich-text field, saved
 * through the plan store. Establishes the pattern (React Hook Form + Zod +
 * a StorageAdapter-backed Zustand action) later plan sections will repeat.
 */
export function VisionEditor({ adapter, initialHtml, aside }: VisionEditorProps) {
  const saveVision = usePlanStore((state) => state.saveVision);
  const saveStatus = usePlanStore((state) => state.saves.vision.status);
  const saveError = usePlanStore((state) => state.saves.vision.error);

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<VisionFormValues>({
    resolver: zodResolver(VisionFormSchema),
    defaultValues: { content: initialHtml },
  });

  const onSubmit = handleSubmit(async (values) => {
    await saveVision(adapter, values.content);
    if (usePlanStore.getState().saves.vision.status === "saved") {
      reset({ content: values.content }); // saved — this is the new clean baseline
    }
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div>
        <h1 id="vision-label" className="heading-1">
          Your vision statement
        </h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          What do you want this land to look like, and why does it matter to you? Write
          it however it comes to you — you can always change it later.
        </p>
      </div>

      {aside}

      <Controller
        control={control}
        name="content"
        render={({ field }) => (
          <RichTextEditor
            id="vision-editor"
            ariaLabelledBy="vision-label"
            initialContent={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving vision statement…" : "Save vision statement"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your vision statement."
        />
      </div>
    </form>
  );
}
