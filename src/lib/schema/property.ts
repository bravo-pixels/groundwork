import { z } from "zod";
import { GUIDELINE_IDS } from "./assessmentGuideline";
import { PlanDateSchema } from "./planDate";

/**
 * A property's cover page and property information —
 * `properties/<id>/property.json`. Fields follow pages 1–2 of the Land
 * Steward Property Management Plan Template; see
 * docs/plan-template-mapping.md for which field holds which template box.
 * The property *description* (template p. 4) is its own file.
 *
 * Only `name` is required — a landowner filling this out during onboarding
 * may not have the rest of it at hand yet, and every other field here is
 * editable later.
 *
 * Fields added after the first release carry `.default(...)` so older
 * files, written before they existed, load with them blank. That's an
 * additive change, not a migration (see CLAUDE.md, "Conventions"), so
 * `schemaVersion` stays 1.
 */

/** In acres. `null` means not entered yet — distinct from a real 0. */
const Acres = z.number().nonnegative().nullable();

/** Template p. 1. */
export const CoverSchema = z.object({
  ownerName: z.string(),
  mailingAddress: z.string(),
  /** Not format-checked here, so a hand-edited file never fails to load; the form checks it. */
  email: z.string(),
  /** When the plan was written — set by the user, not the app. */
  planDate: PlanDateSchema.nullable(),
});
export type Cover = z.infer<typeof CoverSchema>;

/** Template p. 2, "Acreage" — the land-type lines above the total. */
export const AcreageBreakdownSchema = z.object({
  homeSite: Acres,
  irrigated: Acres,
  nonIrrigated: Acres,
  forestWoodland: Acres,
  oakHabitats: Acres,
  other: Acres,
});
/** The land types — one per acreage line, and what a zone's land type can be. */
export const LandTypeSchema = AcreageBreakdownSchema.keyof();
export type LandType = z.infer<typeof LandTypeSchema>;
export type AcreageBreakdown = z.infer<typeof AcreageBreakdownSchema>;

export const EMPTY_COVER: Cover = { ownerName: "", mailingAddress: "", email: "", planDate: null };
export const EMPTY_ACREAGE_BREAKDOWN: AcreageBreakdown = {
  homeSite: null,
  irrigated: null,
  nonIrrigated: null,
  forestWoodland: null,
  oakHabitats: null,
  other: null,
};

export const PropertySchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string(),
  cover: CoverSchema.default(EMPTY_COVER),
  name: z.string().min(1),
  /** Physical location of the property. */
  address: z.string(),
  /** Township, range, section, tax lot. */
  legalDescription: z.string().default(""),
  /** General location — watershed, neighborhood or community. */
  location: z.string().default(""),
  county: z.string(),
  /** Total acreage, typed in — not computed from `acreageBreakdown`. */
  acreage: Acres,
  acreageBreakdown: AcreageBreakdownSchema.default(EMPTY_ACREAGE_BREAKDOWN),
  /**
   * Show the acreage lines as the sums of the zones with each land type,
   * instead of `acreageBreakdown`, which is kept (docs/zone-acreage.md).
   */
  acreageFromZones: z.boolean().default(false),
  zoning: z.string(),
  specialAssessments: z.string(),
  fireProtectionDistrict: z.string().default(""),
  notes: z.string(),
  /**
   * The Rural Resource Guidelines that apply to this land (EM 9335: "Use any
   * of the guideline topics that are relevant to your land"), in the order
   * chosen. Un-choosing one hides it; its saved assessment is kept.
   */
  assessments: z.array(z.enum(GUIDELINE_IDS)).default([]),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export type Property = z.infer<typeof PropertySchema>;

/** The sum of whichever breakdown lines have been filled in, or `null` if none have. */
export function acreageBreakdownTotal(breakdown: AcreageBreakdown): number | null {
  const entered = Object.values(breakdown).filter((acres): acres is number => acres !== null);
  return entered.length === 0 ? null : entered.reduce((sum, acres) => sum + acres, 0);
}
