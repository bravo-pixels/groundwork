import { LEAVE_WITHOUT_ASKING } from "@/components/useUnsavedChanges";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Label } from "@/components/ui/label";
import { SELECT_CLASS } from "@/features/actions/actionText";
import { ACREAGE_LINES } from "@/lib/acreageLines";
import { LandTypeSchema } from "@/lib/schema/property";
import { Textarea } from "@/components/ui/textarea";
import type { Zone, Zones } from "@/lib/schema/zones";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { toAcres } from "@/lib/toAcres";
import { usePlanStore } from "@/stores/plan";

const DetailsFormSchema = z.object({
  name: z.string().trim().min(1, "Name this zone."),
  acres: z.number("Enter a number of acres.").nonnegative("Acreage can't be negative.").nullable(),
  landType: LandTypeSchema.nullable(),
  description: z.string(),
});
type DetailsFormValues = z.infer<typeof DetailsFormSchema>;

interface ZoneDetailsProps {
  adapter: StorageAdapter;
  zone: Zone;
  zones: Zones;
  /** "3 actions, 2 photos and 1 note" — what naming the zone loses on removal; "" for nothing. */
  namedBy: string;
}

/**
 * A zone's own row of the template's p. 3 table — name, acres, and
 * description, main uses, notes — and removing the zone (docs/related-items.md,
 * *The zones table*). Like a photo point's *Finding this spot again*.
 */
export function ZoneDetails({ adapter, zone, zones, namedBy }: ZoneDetailsProps) {
  const saveZones = usePlanStore((state) => state.saveZones);
  const saveStatus = usePlanStore((state) => state.saves.zones.status);
  const saveError = usePlanStore((state) => state.saves.zones.error);
  const navigate = useNavigate();
  const [confirmingRemove, setConfirmingRemove] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<DetailsFormValues>({
    resolver: zodResolver(DetailsFormSchema),
    defaultValues: { name: zone.name, acres: zone.acres, landType: zone.landType, description: zone.description },
  });

  const onSubmit = handleSubmit(async (values) => {
    await saveZones(
      adapter,
      zones.zones.map((existing) => (existing.id === zone.id ? { ...existing, ...values } : existing)),
    );
    if (usePlanStore.getState().saves.zones.status === "saved") reset(values); // saved — the new clean baseline
  });

  async function removeZone() {
    await saveZones(
      adapter,
      zones.zones.filter((existing) => existing.id !== zone.id),
    );
    if (usePlanStore.getState().saves.zones.status === "saved") navigate("/map", LEAVE_WITHOUT_ASKING);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-4">
        <div className="grid w-full max-w-sm gap-1">
          <Label htmlFor="zone-name">Zone or unit</Label>
          <WrappingInput
            id="zone-name"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "zone-name-error" : undefined}
            {...register("name")}
          />
          {errors.name && (
            <p id="zone-name-error" role="alert" className="text-sm text-destructive">
              {errors.name.message}
            </p>
          )}
        </div>
        <div className="grid w-28 gap-1">
          <Label htmlFor="zone-acres">Acres</Label>
          <Input
            id="zone-acres"
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            aria-invalid={errors.acres ? true : undefined}
            aria-describedby={errors.acres ? "zone-acres-error" : undefined}
            {...register("acres", { setValueAs: toAcres })}
          />
        </div>
        <div className="grid w-full max-w-sm gap-1">
          <Label htmlFor="zone-land-type">Land type</Label>
          <select
            id="zone-land-type"
            className={SELECT_CLASS}
            {...register("landType", { setValueAs: (value: unknown) => value || null })}
          >
            <option value="">Not set</option>
            {ACREAGE_LINES.map((line) => (
              <option key={line.key} value={line.key}>
                {line.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {errors.acres && (
        <p id="zone-acres-error" role="alert" className="-mt-3 text-sm text-destructive">
          {errors.acres.message}
        </p>
      )}

      <div className="grid gap-1">
        <Label htmlFor="zone-description">Description, main uses, notes</Label>
        <Textarea id="zone-description" rows={3} {...register("description")} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save zone"}
        </Button>
        <SaveStatus isDirty={isDirty} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save the zone." />
        <span className="flex-1" />
        {!confirmingRemove && (
          <Button type="button" variant="ghost" onClick={() => setConfirmingRemove(true)}>
            Remove zone
          </Button>
        )}
      </div>
      {confirmingRemove && (
        <div className="flex flex-col gap-2 rounded-md border border-border p-3">
          <p className="text-sm text-foreground">
            Remove {zone.name}?{" "}
            {namedBy
              ? `The ${namedBy} that name it stay in your plan, without it.`
              : "Nothing in your plan names it."}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="destructive" onClick={() => void removeZone()}>
              Remove zone
            </Button>
            <Button type="button" variant="ghost" onClick={() => setConfirmingRemove(false)}>
              Keep it
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
