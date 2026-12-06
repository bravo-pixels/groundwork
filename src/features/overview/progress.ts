import type { Actions } from "@/lib/schema/actions";
import type { Assessment } from "@/lib/schema/assessment";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { DESCRIPTION_PARTS, type Description } from "@/lib/schema/description";
import type { Goals } from "@/lib/schema/goals";
import { guideline } from "@/lib/schema/guidelines";
import type { Maps } from "@/lib/schema/maps";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { Property } from "@/lib/schema/property";
import type { Reviews } from "@/lib/schema/reviews";
import type { Values } from "@/lib/schema/values";
import { VALUES_WORKSHEET } from "@/lib/schema/valuesWorksheet";
import type { Vision } from "@/lib/schema/vision";
import type { Zones } from "@/lib/schema/zones";
import { listedActions } from "@/features/actions/actionLinks";
import { progress } from "@/features/assessments/derive";
import { planStartYear, reviewDue } from "@/features/reviews/reviewRules";
import { hasText } from "./text";

/**
 * How far along each part of the plan is — the rules in docs/overview.md,
 * as pure functions of the loaded plan, so Overview and the sidebar agree
 * and the rules are tested without any UI. Nothing here is saved.
 */

export type Status = "not-started" | "started" | "done";

export interface SectionProgress {
  /** Where the section lives — also its id. */
  to: string;
  label: string;
  status: Status;
  /** A few words on how far along it is: "3 of 4 parts". */
  detail: string;
  /** When it was last saved — only for a started section, so empty defaults never count. */
  updatedAt: string | null;
}

export interface Plan {
  property: Property;
  description: Description;
  values: Values;
  vision: Vision;
  maps: Maps;
  zones: Zones;
  assessments: Record<GuidelineId, Assessment>;
  goals: Goals;
  actions: Actions;
  reviews: Reviews;
}

export interface PlanProgress {
  /** Property → Annual review, in the paper plan's order. */
  sections: SectionProgress[];
  /** Each chosen guideline that's in Groundwork, in the order chosen. */
  assessments: SectionProgress[];
  /** The started section saved most recently, if any. */
  continueTo: SectionProgress | null;
}

const last = <T>(items: T[]): T | undefined => items[items.length - 1];
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "a", "a and b", "a, b and c". */
function listOf(words: string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${last(words)}`;
}

function section(
  to: string,
  label: string,
  status: Status,
  detail: string,
  updatedAt: string,
): SectionProgress {
  return { to, label, status, detail, updatedAt: status === "not-started" ? null : updatedAt };
}

function propertyProgress(property: Property): SectionProgress {
  const missing = [
    !property.cover.ownerName.trim() && "owner name",
    !property.county.trim() && "county",
    property.acreage === null && "acreage",
  ].filter((word): word is string => !!word);
  // The name comes from onboarding, so the property is always started.
  return section(
    "/property",
    "Property",
    missing.length ? "started" : "done",
    missing.length ? `add ${listOf(missing)}` : "done",
    property.updatedAt,
  );
}

function mapProgress(maps: Maps, zones: Zones): SectionProgress {
  const m = maps.maps.length;
  const z = zones.zones.length;
  const updatedAt = last([m ? maps.updatedAt : "", z ? zones.updatedAt : ""].sort())!;
  return section(
    "/map",
    "Map and zones",
    m && z ? "done" : m || z ? "started" : "not-started",
    m || z ? `${plural(m, "map")}, ${plural(z, "zone")}` : "no maps or zones yet",
    updatedAt,
  );
}

function descriptionProgress(description: Description): SectionProgress {
  const written = DESCRIPTION_PARTS.filter((part) => hasText(description[part])).length;
  const total = DESCRIPTION_PARTS.length;
  return section(
    "/description",
    "Property description",
    written === total ? "done" : written ? "started" : "not-started",
    `${written} of ${total} parts`,
    description.updatedAt,
  );
}

function valuesProgress(values: Values): SectionProgress {
  const total = VALUES_WORKSHEET.topics.length;
  const rated = VALUES_WORKSHEET.topics.filter((topic) => values.ratings[topic.id]).length;
  return section(
    "/values",
    "Stewardship values",
    rated === total ? "done" : rated ? "started" : "not-started",
    `${rated} of ${total} rated`,
    values.updatedAt,
  );
}

function visionProgress(vision: Vision): SectionProgress {
  const written = hasText(vision.html);
  return section("/vision", "Vision", written ? "done" : "not-started", written ? "written" : "not written yet", vision.updatedAt);
}

/** Done with three or more major goals and a reality check — the paper asks for three to five. */
function goalsProgress(goals: Goals): SectionProgress {
  const n = goals.goals.length;
  const checked = hasText(goals.realityCheck);
  const detail =
    n || checked ? `${plural(n, "goal")} · reality check ${checked ? "written" : "not written yet"}` : "no goals yet";
  return section("/goals", "Goals", n >= 3 && checked ? "done" : n || checked ? "started" : "not-started", detail, goals.updatedAt);
}

/**
 * Judged on the numbered list, planned and in progress (docs/goals.md, *One
 * list of actions*): done once each has a description, a start and a target
 * date, or once there's nothing left on it and something is done.
 */
function actionsProgress(actions: Actions): SectionProgress {
  const all = actions.actions;
  const listed = listedActions(all);
  const planned = listed.every((a) => hasText(a.description) && a.startDate !== null && a.targetEndDate !== null);
  const done = all.filter((a) => a.status === "done").length;
  const monitored = all.filter((a) => a.monitoring.log.length > 0).length;
  const detail = all.length
    ? [plural(all.length, "priority action"), done ? `${done} done` : "", monitored ? `${monitored} monitored` : ""]
        .filter(Boolean)
        .join(" · ")
    : "no actions yet";
  const status = !all.length ? "not-started" : (listed.length ? planned : done > 0) ? "done" : "started";
  return section("/actions", "Priority actions", status, detail, actions.updatedAt);
}

/**
 * Done once last year or this year has a review with *Looking back* written
 * (docs/annual-review.md). Before the plan has been through a whole year,
 * it says when the first review is due, without counting as behind.
 */
export function reviewsProgress(reviews: Reviews, property: Property, now: Date): SectionProgress {
  const start = planStartYear(property.cover.planDate, reviews.reviews);
  const thisYear = now.getFullYear();
  const due = reviewDue(now, start, reviews.reviews);
  const recent = reviews.reviews
    .filter((review) => review.year >= thisYear - 1 && hasText(review.lookingBack))
    .sort((a, b) => b.year - a.year)[0];
  const latest = [...reviews.reviews].sort((a, b) => b.year - a.year)[0];
  const status = recent ? "done" : latest ? "started" : "not-started";
  let detail: string;
  if (recent) detail = `Last reviewed ${recent.reviewedOn ? formatPlanDate(recent.reviewedOn) : recent.year}`;
  else if (due !== null) detail = `${due} not reviewed yet`;
  else if (latest) detail = `${latest.year} review started`;
  else detail = start === null ? "no reviews yet" : `first review due ${start + 1}`;
  return section("/review", "Annual review", status, detail, reviews.updatedAt);
}

/** Anything at all answered or written, in any step. */
function assessmentStarted(a: Assessment): boolean {
  const s = a.summary;
  return (
    a.assessedOn !== null ||
    Object.keys(a.answers).length > 0 ||
    Object.values(a.responses).some((text) => text.trim()) ||
    Object.values(a.records).some((entries) => entries.length > 0) ||
    a.review.healthy.length + a.review.concerns.length + a.review.investigate.length > 0 ||
    a.review.overallCondition !== null ||
    Object.keys(a.review.systems).length > 0 ||
    s.goals.length + s.followUps.length > 0 ||
    hasText(s.findings) ||
    Object.values(s.extra).some(hasText)
  );
}

function assessmentProgress(id: GuidelineId, assessment: Assessment): SectionProgress | null {
  const entry = guideline(id);
  if (!entry.content) return null;
  const content = entry.content;

  let answered = 0;
  let total = 0;
  for (const worksheet of content.worksheets) {
    const counts = progress(content, worksheet.id, assessment.answers, assessment.responses);
    answered += counts.answered;
    total += counts.total;
  }
  const s = assessment.summary;
  const summaryDone = hasText(s.findings) || s.followUps.length > 0;
  const summaryStarted = summaryDone || s.goals.length > 0 || Object.values(s.extra).some(hasText);
  const started = assessmentStarted(assessment);
  const done = answered === total && summaryDone;

  const sheets = content.worksheets.length === 1 ? "worksheet" : "worksheets";
  const summary = summaryDone ? "done" : summaryStarted ? "started" : "not started";
  return section(
    `/assessments/${id}`,
    entry.shortTitle,
    done ? "done" : started ? "started" : "not-started",
    done ? "done" : started ? `${sheets} ${answered} of ${total} · summary ${summary}` : "not started",
    assessment.updatedAt,
  );
}

export function planProgress(plan: Plan, now = new Date()): PlanProgress {
  const assessments = plan.property.assessments
    .map((id) => assessmentProgress(id, plan.assessments[id]))
    .filter((p): p is SectionProgress => p !== null);
  const doneCount = assessments.filter((a) => a.status === "done").length;
  const latest = last(assessments.map((a) => a.updatedAt ?? "").sort()) ?? "";

  const sections = [
    propertyProgress(plan.property),
    mapProgress(plan.maps, plan.zones),
    descriptionProgress(plan.description),
    valuesProgress(plan.values),
    visionProgress(plan.vision),
    section(
      "/assessments",
      "Resource assessments",
      assessments.length && doneCount === assessments.length ? "done" : assessments.length ? "started" : "not-started",
      assessments.length ? `${doneCount} of ${assessments.length} done` : "none chosen yet",
      latest,
    ),
    goalsProgress(plan.goals),
    actionsProgress(plan.actions),
    reviewsProgress(plan.reviews, plan.property, now),
  ];

  // The aggregate row isn't a place to continue to — its assessments are.
  const candidates = [...sections.filter((s) => s.to !== "/assessments"), ...assessments].filter((s) => s.updatedAt);
  const continueTo = candidates.sort((a, b) => (a.updatedAt! < b.updatedAt! ? 1 : -1))[0] ?? null;

  return { sections, assessments, continueTo };
}
