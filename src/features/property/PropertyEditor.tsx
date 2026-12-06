import type { ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Link } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WrappingInput } from "@/components/ui/wrapping-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlanDateSchema } from "@/lib/schema/planDate";
import {
  acreageBreakdownTotal,
  EMPTY_ACREAGE_BREAKDOWN,
  EMPTY_COVER,
  type Property,
} from "@/lib/schema/property";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { PlanDateInput } from "@/components/PlanDateInput";
import { firstErrorMessage } from "@/lib/formErrors";
import { toAcres } from "@/lib/toAcres";
import { ACREAGE_LINES } from "@/lib/acreageLines";
import { ZoneAcreage } from "./ZoneAcreage";
import { ZoneAcreageNotes } from "./ZoneAcreageNotes";

const Acres = z
  .number("Enter a number of acres.")
  .nonnegative("Acreage can't be negative.")
  .nullable();

const PropertyFormSchema = z.object({
  cover: z.object({
    ownerName: z.string(),
    mailingAddress: z.string(),
    email: z.union([z.literal(""), z.email("That doesn't look like an email address.")]),
    planDate: PlanDateSchema.nullable(),
  }),
  name: z.string().min(1, "Enter a name for your property."),
  address: z.string(),
  legalDescription: z.string(),
  location: z.string(),
  county: z.string(),
  acreage: Acres,
  acreageBreakdown: z.object({
    homeSite: Acres,
    irrigated: Acres,
    nonIrrigated: Acres,
    forestWoodland: Acres,
    oakHabitats: Acres,
    other: Acres,
  }),
  acreageFromZones: z.boolean(),
  zoning: z.string(),
  specialAssessments: z.string(),
  fireProtectionDistrict: z.string(),
  notes: z.string(),
});
type PropertyFormValues = z.infer<typeof PropertyFormSchema>;

const BLANK_VALUES: PropertyFormValues = {
  cover: EMPTY_COVER,
  name: "",
  address: "",
  legalDescription: "",
  location: "",
  county: "",
  acreage: null,
  acreageBreakdown: EMPTY_ACREAGE_BREAKDOWN,
  acreageFromZones: false,
  zoning: "",
  specialAssessments: "",
  fireProtectionDistrict: "",
  notes: "",
};

function toForm(property: Property): PropertyFormValues {
  return {
    cover: property.cover,
    name: property.name,
    address: property.address,
    legalDescription: property.legalDescription,
    location: property.location,
    county: property.county,
    acreage: property.acreage,
    acreageBreakdown: property.acreageBreakdown,
    acreageFromZones: property.acreageFromZones,
    zoning: property.zoning,
    specialAssessments: property.specialAssessments,
    fireProtectionDistrict: property.fireProtectionDistrict,
    notes: property.notes,
  };
}

interface PropertyEditorProps {
  adapter: StorageAdapter;
  /** `null` when there's no property yet — onboarding creating the first one. */
  initialProperty: Property | null;
  /**
   * `"essentials"` (onboarding) shows just name, address, county and total
   * acreage, so getting started stays quick; `"all"` (the Property page)
   * shows the template's full cover page and property information. Fields
   * not shown keep their values either way.
   */
  fields: "essentials" | "all";
  /** Fills in the name when creating: the name given for a new plan (docs/plans.md). */
  suggestedName?: string;
  /** Called after a successful save. Onboarding uses this to move on; the permanent Property page doesn't need it. */
  onSaved?: () => void;
}

/**
 * The cover page and property information — template pages 1–2 (see
 * docs/plan-template-mapping.md). Used both by onboarding (creating the
 * first property) and the permanent Property page (editing it after) —
 * `saveProperty` handles both the same way.
 */
export function PropertyEditor({ adapter, initialProperty, fields, onSaved, suggestedName = "" }: PropertyEditorProps) {
  const saveProperty = usePlanStore((state) => state.saveProperty);
  const saveStatus = usePlanStore((state) => state.saves.property.status);
  const saveError = usePlanStore((state) => state.saves.property.error);
  const zones = usePlanStore((state) => state.zones?.zones) ?? [];
  const isCreating = initialProperty === null;
  const showAll = fields === "all";

  const {
    control,
    register,
    handleSubmit,
    reset,
    getValues,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(PropertyFormSchema),
    defaultValues: initialProperty ? toForm(initialProperty) : { ...BLANK_VALUES, name: suggestedName },
  });

  const onSubmit = handleSubmit(async (values) => {
    const saved = await saveProperty(adapter, values);
    if (saved) {
      reset(values); // this is the new clean baseline
      onSaved?.();
    }
  });

  const fromZones = useWatch({ control, name: "acreageFromZones" });
  const totalAcres = useWatch({ control, name: "acreage" });

  function setFromZones(on: boolean) {
    // A typed line that can't be saved would block saving from out of sight, so it goes back to what's saved.
    if (on) {
      for (const { key } of ACREAGE_LINES) {
        if (!Acres.safeParse(getValues(`acreageBreakdown.${key}`)).success) {
          setValue(`acreageBreakdown.${key}`, initialProperty?.acreageBreakdown[key] ?? null, { shouldDirty: true, shouldValidate: true });
        }
      }
    }
    setValue("acreageFromZones", on, { shouldDirty: true });
  }

  const total = (
    <Field id="property-acreage" label="Total acreage" error={errors.acreage?.message}>
      {(describedBy) => (
        <Input
          id="property-acreage"
          type="number"
          step="any"
          min={0}
          className="w-32"
          aria-invalid={!!errors.acreage}
          aria-describedby={describedBy}
          {...register("acreage", { setValueAs: toAcres })}
        />
      )}
    </Field>
  );

  return (
    // noValidate: the schema's messages, not the browser's popups, report problems.
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8">
      {showAll && (
        <Section
          title="Cover page"
          description="Who the plan belongs to, as it appears on the front of your plan."
        >
          <Field id="cover-owner-name" label="Your name">
            {(describedBy) => (
              <WrappingInput id="cover-owner-name" aria-describedby={describedBy} {...register("cover.ownerName")} />
            )}
          </Field>
          <Field id="cover-mailing-address" label="Mailing address">
            {(describedBy) => (
              <Textarea
                id="cover-mailing-address"
                rows={2}
                aria-describedby={describedBy}
                {...register("cover.mailingAddress")}
              />
            )}
          </Field>
          <Field id="cover-email" label="Email" error={errors.cover?.email?.message}>
            {(describedBy) => (
              <Input
                id="cover-email"
                type="email"
                aria-invalid={!!errors.cover?.email}
                aria-describedby={describedBy}
                {...register("cover.email")}
              />
            )}
          </Field>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Plan date</legend>
            <p id="cover-plan-date-hint" className="-mt-1 text-xs text-muted-foreground">
              When you wrote this plan. A year is enough; add a season or month if you like.
            </p>
            <Controller
              control={control}
              name="cover.planDate"
              render={({ field, fieldState }) => (
                <>
                  <PlanDateInput
                    id="cover-plan-date"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    invalid={fieldState.invalid}
                    describedBy={
                      fieldState.error ? "cover-plan-date-hint cover-plan-date-error" : "cover-plan-date-hint"
                    }
                  />
                  {fieldState.invalid && (
                    <p id="cover-plan-date-error" role="alert" className="text-sm text-destructive">
                      {firstErrorMessage(fieldState.error) ?? "Enter a valid date."}
                    </p>
                  )}
                </>
              )}
            />
          </fieldset>
        </Section>
      )}

      <Section title={showAll ? "Property information" : undefined}>
        <Field id="property-name" label="Property name" error={errors.name?.message}>
          {(describedBy) => (
            <Input
              id="property-name"
              aria-invalid={!!errors.name}
              aria-describedby={describedBy}
              {...register("name")}
            />
          )}
        </Field>

        <Field id="property-address" label="Property address" hint="The physical location of the property.">
          {(describedBy) => (
            <WrappingInput id="property-address" aria-describedby={describedBy} {...register("address")} />
          )}
        </Field>

        {showAll && (
          <>
            <Field
              id="property-legal-description"
              label="Legal description"
              hint="Township, range, section, tax lot. Get this from your deed or property tax statement."
            >
              {(describedBy) => (
                <Textarea
                  id="property-legal-description"
                  rows={2}
                  aria-describedby={describedBy}
                  {...register("legalDescription")}
                />
              )}
            </Field>
            <Field
              id="property-location"
              label="Location"
              hint="General location — watershed, neighborhood or community, if known. For example, Butler Creek Watershed."
            >
              {(describedBy) => (
                <WrappingInput id="property-location" aria-describedby={describedBy} {...register("location")} />
              )}
            </Field>
          </>
        )}

        <div className="grid grid-cols-2 gap-4">
          <Field id="property-county" label="County">
            {(describedBy) => (
              <Input id="property-county" aria-describedby={describedBy} {...register("county")} />
            )}
          </Field>
          {!showAll && total}
        </div>

        {showAll && (
          <>
            <Field
              id="property-zoning"
              label="Zoning"
              hint="Zoning may limit what you can build on your property or what you can do with it."
            >
              {(describedBy) => (
                <WrappingInput id="property-zoning" aria-describedby={describedBy} {...register("zoning")} />
              )}
            </Field>
            <Field
              id="property-assessments"
              label="Special assessment"
              hint="You may qualify for, or wish to qualify for, a forest or farm deferral program, which lowers your assessed value and taxes."
            >
              {(describedBy) => (
                <WrappingInput
                  id="property-assessments"
                  aria-describedby={describedBy}
                  {...register("specialAssessments")}
                />
              )}
            </Field>
            <Field
              id="property-fire-district"
              label="Fire protection district"
              hint="Who provides structural fire protection? Are you in a fire district? Not everyone is."
            >
              {(describedBy) => (
                <WrappingInput
                  id="property-fire-district"
                  aria-describedby={describedBy}
                  {...register("fireProtectionDistrict")}
                />
              )}
            </Field>
          </>
        )}
      </Section>

      {showAll && (
        <Section title="Acreage" description={
            fromZones
              ? "Added up from your zones. To change a line, change the acres or land type on a zone's page."
              : "Break your acreage down by land type, as far as you know it."
          }>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-2 text-foreground">
              <input
                type="checkbox"
                className="size-4 accent-primary disabled:opacity-50"
                checked={fromZones}
                disabled={zones.length === 0 && !fromZones}
                onChange={(event) => setFromZones(event.target.checked)}
              />
              Use acres from my zones
            </label>
            {zones.length === 0 && (
              <Link to="/map" className="text-muted-foreground underline underline-offset-2">
                Add zones first
              </Link>
            )}
          </div>
          {fromZones ? (
            <ZoneAcreage zones={zones} />
          ) : (
            <div className="grid gap-2">
              {ACREAGE_LINES.map((line) => {
                const id = `acreage-${line.key}`;
                const error = errors.acreageBreakdown?.[line.key]?.message;
                return (
                  <div key={line.key} className="grid grid-cols-[8rem_1fr] items-center gap-x-3">
                    <Input
                      id={id}
                      type="number"
                      step="any"
                      min={0}
                      aria-invalid={!!error}
                      aria-describedby={error ? `${id}-error` : undefined}
                      {...register(`acreageBreakdown.${line.key}`, { setValueAs: toAcres })}
                    />
                    <Label htmlFor={id} className="font-normal">
                      {line.label}
                    </Label>
                    {error && (
                      <p id={`${id}-error`} role="alert" className="col-start-2 text-sm text-destructive">
                        {error}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {total}
          {fromZones ? <ZoneAcreageNotes zones={zones} total={totalAcres} /> : <AcreageCheck control={control} />}
        </Section>
      )}

      {showAll && (
        <Field id="property-notes" label="Notes">
          {(describedBy) => (
            <Textarea id="property-notes" rows={4} aria-describedby={describedBy} {...register("notes")} />
          )}
        </Field>
      )}

      <div className="flex items-center gap-3">
        {/* A name carried over from Start a new plan counts as a change: it hasn't been saved. */}
        <Button type="submit" disabled={(!isDirty && !(isCreating && suggestedName)) || isSubmitting}>
          {isSubmitting ? "Saving…" : isCreating ? "Continue" : "Save property"}
        </Button>
        <SaveStatus
          isDirty={isDirty}
          status={saveStatus}
          error={saveError?.message}
          fallbackError="Couldn't save your property."
        />
      </div>
    </form>
  );
}

/**
 * The quiet note under the acreage lines when they don't add up to the total
 * (see docs/plan-template-mapping.md, "Acreage total is typed in"). Never an
 * error: the breakdown is often a rough estimate.
 */
function AcreageCheck({ control }: { control: ReturnType<typeof useForm<PropertyFormValues>>["control"] }) {
  const breakdown = useWatch({ control, name: "acreageBreakdown" });
  const total = useWatch({ control, name: "acreage" });
  const sum = acreageBreakdownTotal(breakdown);
  if (sum === null || (total !== null && Math.abs(sum - total) < 0.005)) return null;

  const acres = (n: number) => `${Number(n.toFixed(2))} ${n === 1 ? "acre" : "acres"}`;
  return (
    <p role="status" className="text-sm text-muted-foreground">
      {total === null
        ? `Your acreage lines add up to ${acres(sum)}.`
        : `Your acreage lines add up to ${acres(sum)}, not the ${acres(total)} total.`}
    </p>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5">
      {title && (
        <div>
          <h2 className="heading-2">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

/**
 * A labelled field with optional help text and error. `children` receives
 * the `aria-describedby` value pointing at whichever of those are shown.
 */
function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children(describedBy)}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
