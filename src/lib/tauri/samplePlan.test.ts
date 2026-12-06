import { beforeEach, describe, expect, it } from "vitest";
import type { z } from "zod";
import { ActionsSchema } from "@/lib/schema/actions";
import { AssessmentSchema } from "@/lib/schema/assessment";
import { DescriptionSchema } from "@/lib/schema/description";
import { GoalsSchema } from "@/lib/schema/goals";
import { ReviewsSchema } from "@/lib/schema/reviews";
import { NotesSchema } from "@/lib/schema/notes";
import { ContactsSchema } from "@/lib/schema/contacts";
import { ReferencesSchema } from "@/lib/schema/references";
import { AttachmentSchema } from "@/lib/schema/attachment";
import { beforeAndAfter } from "@/features/actions/monitoring";
import { referenceSections } from "@/features/references/referenceLinks";
import { GroundworkIndexSchema } from "@/lib/schema/groundworkIndex";
import { GUIDELINES } from "@/lib/schema/guidelines";
import { MapsSchema } from "@/lib/schema/maps";
import { PhotoSchema } from "@/lib/schema/photo";
import { PhotoPointsSchema } from "@/lib/schema/photoPoints";
import { PropertySchema } from "@/lib/schema/property";
import { ValuesSchema } from "@/lib/schema/values";
import { VisionSchema } from "@/lib/schema/vision";
import { ZonesSchema } from "@/lib/schema/zones";
import { InMemoryAdapter } from "@/lib/storage/InMemoryAdapter";
import { usePlanStore } from "@/stores/plan";

/**
 * The sample plan (docs/sample-plan.md) must stay a valid, full plan as the
 * schemas and guidelines grow: every file passes its schema, it loads
 * through the real store, every section comes back filled, and every
 * guideline that's in Groundwork has sample answers keyed by real ids.
 */

const PREFIX = "../../../e2e/fixtures/sample-plan/";
// JSON files as text; every file (the map image too) by path.
const JSON_FILES = import.meta.glob("../../../e2e/fixtures/sample-plan/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;
const ALL_FILES = Object.keys(import.meta.glob("../../../e2e/fixtures/sample-plan/**/*"));

const FILES = ALL_FILES.map((path) => path.slice(PREFIX.length)).sort();
const text = (path: string) => JSON_FILES[PREFIX + path];
const read = (path: string) => JSON.parse(text(path) ?? "null") as unknown;

/** Which schema a file in the plan folder must pass. */
function schemaFor(path: string): z.ZodType | "binary" | null {
  if (path === "groundwork.json") return GroundworkIndexSchema;
  const inProperty = path.replace(/^properties\/[^/]+\//, "");
  if (/^maps\/[a-z0-9-]+\.(png|jpg|pdf)$/.test(inProperty)) return "binary";
  if (/^photos\/[A-Za-z0-9][A-Za-z0-9 -]*\.(png|jpg|heic)$/.test(inProperty)) return "binary";
  if (/^photos\/[A-Za-z0-9][A-Za-z0-9 -]*\.json$/.test(inProperty)) return PhotoSchema;
  if (/^attachments\/[A-Za-z0-9][A-Za-z0-9 -]*\.(pdf|png|jpg)$/.test(inProperty)) return "binary";
  if (/^attachments\/[A-Za-z0-9][A-Za-z0-9 -]*\.json$/.test(inProperty)) return AttachmentSchema;
  if (/^assessments\/[a-z]+\.json$/.test(inProperty)) return AssessmentSchema;
  const bySection: Record<string, z.ZodType> = {
    "property.json": PropertySchema,
    "description.json": DescriptionSchema,
    "values.json": ValuesSchema,
    "vision.json": VisionSchema,
    "maps.json": MapsSchema,
    "zones.json": ZonesSchema,
    "photo-points.json": PhotoPointsSchema,
    "goals.json": GoalsSchema,
    "actions.json": ActionsSchema,
    "reviews.json": ReviewsSchema,
    "notes.json": NotesSchema,
    "contacts.json": ContactsSchema,
    "references.json": ReferencesSchema,
  };
  return bySection[inProperty] ?? null;
}

describe("the sample plan", () => {
  beforeEach(() => usePlanStore.getState().reset());

  it("is made only of files a plan folder holds, each passing its schema", () => {
    expect(FILES.length).toBeGreaterThan(0);
    for (const path of FILES) {
      const schema = schemaFor(path);
      expect(schema, `${path} isn't a plan file`).not.toBeNull();
      if (schema && schema !== "binary") {
        expect(schema.safeParse(read(path)).error?.issues, path).toBeUndefined();
      }
    }
  });

  it("loads through the store with every section filled in", async () => {
    const adapter = new InMemoryAdapter();
    // The store reads JSON; for the map image only its presence matters here.
    for (const path of FILES) await adapter.writeBinary(path, new TextEncoder().encode(text(path) ?? "image"));
    await usePlanStore.getState().openPlan(adapter);

    const state = usePlanStore.getState();
    expect(state.error).toBeNull();
    expect(state.status).toBe("ready");
    expect(state.property?.name).toBe("Madrone Hollow");
    expect(state.description?.history).not.toBe("");
    expect(Object.keys(state.values?.ratings ?? {}).length).toBeGreaterThan(10);
    expect(state.vision?.html).not.toBe("");
    expect(state.zones?.zones.length).toBeGreaterThan(0);
    for (const map of state.maps?.maps ?? []) {
      const found = await adapter.exists(`properties/${state.propertyId}/maps/${map.image}`);
      expect(found.ok && found.value, map.image).toBe(true);
    }
    expect(state.maps?.maps.length).toBeGreaterThan(0);

    // Photo points, photos in sections, and an old print dated only by its year.
    expect(state.photos?.unreadable).toEqual([]);
    expect(state.attachments?.unreadable).toEqual([]);
    expect(state.attachments?.attachments.length).toBeGreaterThan(2);
    expect(state.photoPoints?.points.length).toBeGreaterThan(1);
    const photos = state.photos?.photos ?? [];
    for (const photo of photos) {
      const found = await adapter.exists(`properties/${state.propertyId}/photos/${photo.file}`);
      expect(found.ok && found.value, photo.file).toBe(true);
    }
    const places = new Set(photos.flatMap((photo) => photo.places.map((place) => place.split(":")[0])));
    expect([...places].sort()).toEqual(["action", "assessment", "description", "note", "point", "zone"]);
    expect(photos.some((photo) => photo.takenOn && photo.takenOn.month === undefined && !photo.takenOn.season)).toBe(true);
    for (const point of state.photoPoints?.points ?? []) {
      expect(photos.filter((photo) => photo.places.includes(`point:${point.id}`)).length, point.name).toBeGreaterThan(1);
    }
  });

  it("has major goals, a reality check, and actions in each stage, linked to real follow-ups, goals and zones", () => {
    const goals = GoalsSchema.parse(read("properties/sample-property/goals.json"));
    const actions = ActionsSchema.parse(read("properties/sample-property/actions.json")).actions;
    const zones = ZonesSchema.parse(read("properties/sample-property/zones.json")).zones.map((zone) => zone.id);
    expect(goals.goals.length).toBeGreaterThanOrEqual(3);
    expect(goals.realityCheck).not.toBe("");
    expect(new Set(actions.map((action) => action.status))).toEqual(new Set(["planned", "in-progress", "done", "dropped"]));
    // The project record has a planned action done and a project that was never planned.
    const record = actions.filter((action) => action.status === "done");
    expect(record.length).toBeGreaterThan(1);
    expect(record.every((action) => action.completion.endDate && action.completion.notes)).toBe(true);
    // Monitoring: a done project with its before/after pair and visits, an action watched from a photo point.
    const photos = FILES.filter((path) => /\/photos\/.*\.json$/.test(path)).map((path) => PhotoSchema.parse(read(path)));
    const monitored = actions.find((action) => action.monitoring.log.length > 1);
    expect(monitored?.status).toBe("done");
    const points = PhotoPointsSchema.parse(read("properties/sample-property/photo-points.json")).points;
    const pair = beforeAndAfter(monitored!, points, photos);
    expect(pair.before && pair.after && pair.before.id !== pair.after.id).toBe(true);
    expect(photos.some((photo) => photo.places.includes(`action:${monitored?.id}`))).toBe(true);
    expect(actions.some((action) => action.monitoring.pointIds.length > 0)).toBe(true);
    // An annual review whose focus names open actions, in a year with maintenance to promote.
    const reviews = ReviewsSchema.parse(read("properties/sample-property/reviews.json")).reviews;
    expect(reviews.length).toBeGreaterThan(0);
    for (const review of reviews) {
      for (const id of review.focusActionIds) {
        expect(["planned", "in-progress"], id).toContain(actions.find((action) => action.id === id)?.status);
      }
      const visits = actions.flatMap((action) => action.monitoring.log).filter((visit) => visit.date?.year === review.year);
      expect(visits.some((visit) => visit.followUp), String(review.year)).toBe(true);
    }
    // Field notes: dated and undated, with and without places, one with a photo.
    const notes = NotesSchema.parse(read("properties/sample-property/notes.json")).notes;
    expect(notes.some((note) => note.date === null)).toBe(true);
    expect(notes.some((note) => note.places.length === 0)).toBe(true);
    expect(notes.every((note) => note.places.every((at) => !at.startsWith("action:")))).toBe(true);
    for (const id of notes.flatMap((note) => note.places.filter((at) => at.startsWith("zone:")).map((at) => at.slice(5)))) {
      expect(zones).toContain(id);
    }
    expect(photos.some((photo) => notes.some((note) => photo.places.includes(`note:${note.id}`)))).toBe(true);
    // Contacts, some named on actions.
    const contacts = ContactsSchema.parse(read("properties/sample-property/contacts.json")).contacts.map((c) => c.id);
    expect(actions.some((action) => action.contactIds.length > 0)).toBe(true);
    for (const id of actions.flatMap((action) => action.contactIds)) expect(contacts).toContain(id);
    // References: your own links, and changes that still match a program link.
    const refs = ReferencesSchema.parse(read("properties/sample-property/references.json"));
    expect(refs.references.length).toBeGreaterThan(0);
    const sections = referenceSections([], refs);
    const programKeys = new Set(sections.flatMap((s) => [...s.groups.flatMap((g) => g.items), ...s.retired]).map((i) => i.key));
    for (const change of refs.programLinks) expect(programKeys, change.of).toContain(change.of);
    expect(refs.programLinks.some((c) => c.retired)).toBe(true);
    // Attachments: each sidecar beside its file, a PDF with text to search, one on an action.
    const attached = FILES.filter((path) => /\/attachments\/.*\.json$/.test(path)).map((path) => AttachmentSchema.parse(read(path)));
    expect(attached.length).toBeGreaterThan(2);
    for (const a of attached) expect(FILES, a.file).toContain(`properties/sample-property/attachments/${a.file}`);
    expect(attached.some((a) => a.text.includes("Nitrate"))).toBe(true);
    expect(attached.some((a) => a.places.some((p) => p.startsWith("action:")))).toBe(true);
    for (const action of actions) {
      for (const id of action.goalIds) expect(goals.goals.map((goal) => goal.id), action.title).toContain(id);
      for (const id of action.zoneIds) expect(zones, action.title).toContain(id);
      for (const source of action.sources) {
        const assessment = AssessmentSchema.parse(read(`properties/sample-property/assessments/${source.assessment}.json`));
        expect(assessment.summary.followUps.map((item) => item.id), action.title).toContain(source.followUpId);
      }
    }
    for (const from of goals.goals.flatMap((goal) => goal.from)) {
      const [, id, goalId] = from.split(":");
      const assessment = AssessmentSchema.parse(read(`properties/sample-property/assessments/${id}.json`));
      expect(assessment.summary.goals.map((item) => item.id), from).toContain(goalId);
    }
  });

  it("chooses and fills in every guideline that's in Groundwork", () => {
    const property = PropertySchema.parse(read("properties/sample-property/property.json"));
    for (const entry of GUIDELINES.filter((g) => g.content)) {
      expect(property.assessments, `${entry.id} isn't chosen`).toContain(entry.id);
      const assessment = AssessmentSchema.parse(read(`properties/sample-property/assessments/${entry.id}.json`));
      expect(Object.keys(assessment.answers).length, entry.id).toBeGreaterThan(0);
      expect(assessment.summary.followUps.length, entry.id).toBeGreaterThan(0);
    }
  });

  it("keys answers, written answers and fill-in tables by ids the guideline has", () => {
    for (const entry of GUIDELINES.filter((g) => g.content)) {
      const sections = entry.content!.worksheets.flatMap((worksheet) => worksheet.sections);
      const rowIds = new Set(
        sections.flatMap((s) => (s.kind === "checklist" ? s.rows.flatMap((r) => ("id" in r ? [r.id] : [])) : [])),
      );
      const boxIds = new Set(
        sections.flatMap((s) => (s.kind === "questions" ? s.questions.flatMap((q) => (q.parts ?? [q]).map((b) => b.id)) : [])),
      );
      const recordIds = new Set(sections.flatMap((s) => (s.kind === "records" ? [s.id] : [])));
      const assessment = AssessmentSchema.parse(read(`properties/sample-property/assessments/${entry.id}.json`));

      for (const id of Object.keys(assessment.answers)) expect(rowIds, `${entry.id}: ${id}`).toContain(id);
      for (const id of Object.keys(assessment.responses)) expect(boxIds, `${entry.id}: ${id}`).toContain(id);
      for (const id of Object.keys(assessment.records)) expect(recordIds, `${entry.id}: ${id}`).toContain(id);
    }
  });
});
