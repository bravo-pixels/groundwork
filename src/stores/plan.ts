import type { z } from "zod";
import { create } from "zustand";
import { log } from "@/lib/log";
import type { StorageAdapter, StorageError } from "@/lib/storage/StorageAdapter";
import { ioError } from "@/lib/storage/errors";
import { applyMigrations, findPendingMigrations, type PendingMigration } from "@/lib/storage/migrate";
import { APP_VERSION, isNewerVersion } from "@/lib/version";
import {
  GroundworkIndexSchema,
  type GroundworkIndex,
  type PropertyIndexEntry,
} from "@/lib/schema/groundworkIndex";
import { ActionsSchema, emptyActions, type Action, type Actions } from "@/lib/schema/actions";
import { AssessmentSchema, emptyAssessment, type Assessment } from "@/lib/schema/assessment";
import { GUIDELINE_IDS, type GuidelineId } from "@/lib/schema/assessmentGuideline";
import { DescriptionSchema, emptyDescription, type Description } from "@/lib/schema/description";
import {
  emptyMaps,
  isPdfMap,
  mapImageExtension,
  MapsSchema,
  type MapEntry,
  type Maps,
} from "@/lib/schema/maps";
import {
  photoExtension,
  photoFileName,
  PhotoSchema,
  photoSidecarName,
  place,
  type Photo,
  type Place,
} from "@/lib/schema/photo";
import { emptyGoals, GoalsSchema, type Goals } from "@/lib/schema/goals";
import { byName, ContactsSchema, emptyContacts, type Contact, type Contacts } from "@/lib/schema/contacts";
import { emptyReferences, ReferencesSchema, type References } from "@/lib/schema/references";
import {
  attachmentExtension,
  attachmentFileName,
  attachmentSidecarName,
  ATTACHMENT_TYPES,
  titleFromFileName,
  type Attachment,
} from "@/lib/schema/attachment";
import { loadAttachments, unusedAttachmentName, writeAttachmentSidecar, type AttachmentLibrary } from "./attachmentStorage";
import { emptyNotes, newestNotesFirst, NotesSchema, type FieldNote, type Notes } from "@/lib/schema/notes";
import { emptyReviews, ReviewsSchema, type AnnualReview, type Reviews } from "@/lib/schema/reviews";
import { emptyPhotoPoints, PhotoPointsSchema, type PhotoPoint, type PhotoPoints } from "@/lib/schema/photoPoints";
import type { PlanDate } from "@/lib/schema/planDate";
import { PropertySchema, type Property } from "@/lib/schema/property";
import { emptyValues, ValuesSchema, type Values } from "@/lib/schema/values";
import { emptyVision, VisionSchema, type Vision } from "@/lib/schema/vision";
import { emptyZones, ZonesSchema, type Zones } from "@/lib/schema/zones";
import {
  actionsPath,
  attachmentPath,
  attachmentsDir,
  assessmentPath,
  descriptionPath,
  contactsPath,
  goalsPath,
  notesPath,
  referencesPath,
  reviewsPath,
  GROUNDWORK_INDEX_PATH,
  mapImagePath,
  mapsPath,
  photoPath,
  photoPointsPath,
  photosDir,
  propertyPath,
  valuesPath,
  visionPath,
  zonesPath,
} from "@/lib/schema/planPaths";

/**
 * The "plan" domain store (see CLAUDE.md, "State: Zustand — single store per
 * domain"). Holds the currently open property: its cover info and each
 * other part of its plan (`PropertyContent`). A plan folder can hold several
 * properties (each under `properties/<id>/`, all listed in
 * `groundwork.json`); this store has one of them open at a time. The MVP UI
 * only ever opens the first, but nothing here assumes there is only one.
 *
 * Every action takes a `StorageAdapter` as a parameter rather than reaching
 * for one itself, so this store is tested against `InMemoryAdapter` (see
 * `plan.test.ts`) exactly as CLAUDE.md's testing conventions ask, with no
 * Tauri mocking involved. The app wires a `FolderAdapter` at the UI layer.
 */

type PlanStatus = "idle" | "loading" | "needs-property" | "ready" | "error";
type SaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * Everything about a property beyond its cover info — each its own file in
 * the property folder, loaded together by `loadPropertyContent`. A new plan
 * section adds its file here, to `NO_CONTENT`, and to `loadPropertyContent`.
 */
interface PropertyContent {
  vision: Vision;
  values: Values;
  description: Description;
  maps: Maps;
  zones: Zones;
  photoPoints: PhotoPoints;
  photos: PhotoLibrary;
  /** One per guideline — empty for any not started, whether chosen or not. */
  assessments: Record<GuidelineId, Assessment>;
  goals: Goals;
  actions: Actions;
  reviews: Reviews;
  notes: Notes;
  contacts: Contacts;
  references: References;
  attachments: AttachmentLibrary;
}

type ContentState = { [K in keyof PropertyContent]: PropertyContent[K] | null };

/** No property open, or one whose content hasn't loaded yet. */
const NO_CONTENT: ContentState = {
  vision: null,
  values: null,
  description: null,
  maps: null,
  zones: null,
  photoPoints: null,
  photos: null,
  assessments: null,
  goals: null,
  actions: null,
  reviews: null,
  notes: null,
  contacts: null,
  references: null,
  attachments: null,
};

/**
 * The parts of the plan that save on their own, each with its own status so
 * each form shows its own "Saved." `assessment` is shared by every
 * assessment step (one is on screen at a time); `choices` is which
 * guidelines apply; `photos` and `attachments` cover adding, editing and
 * deleting; `actions` covers the list and each action's page.
 */
const SAVE_SECTIONS = [
  "property",
  "vision",
  "values",
  "description",
  "maps",
  "zones",
  "photoPoints",
  "photos",
  "assessment",
  "choices",
  "goals",
  "reviews",
  "notes",
  "contacts",
  "references",
  "attachments",
  "actions",
] as const;
export type SaveSection = (typeof SAVE_SECTIONS)[number];

export interface SectionSave {
  status: SaveStatus;
  error: StorageError | null;
}

const IDLE: SectionSave = { status: "idle", error: null };
const IDLE_SAVES = Object.fromEntries(SAVE_SECTIONS.map((section) => [section, IDLE])) as Record<SaveSection, SectionSave>;

interface PlanState extends ContentState {
  status: PlanStatus;
  error: StorageError | null;
  propertyId: string | null;
  property: Property | null;
  saves: Record<SaveSection, SectionSave>;
  /**
   * Counts every open, reset and new property. A save or load that finishes
   * after the count has moved on belongs to a plan no longer open, and is
   * dropped rather than shown with this one (docs/audit-2026-11.md, A-05).
   */
  generation: number;
  /**
   * The newer Groundwork that last opened this plan, if any. The plan is then
   * shown read-only: this app would drop fields it doesn't know
   * (docs/audit-2026-11.md, A-04).
   */
  newerVersion: string | null;
  /**
   * Files in this plan still in an older shape (docs/migrations.md). While
   * any are left the plan is read-only, and a note offers to update it.
   * Never set when `newerVersion` is.
   */
  pendingMigrations: PendingMigration[];
}

/**
 * What the property-cover form collects — everything `saveProperty` needs
 * beyond bookkeeping fields. The chosen guidelines are saved separately, by
 * `chooseAssessments`.
 */
export type PropertyFormValues = Omit<
  Property,
  "schemaVersion" | "id" | "createdAt" | "updatedAt" | "assessments"
>;

/** What the description form hands `saveDescription` — everything but bookkeeping. */
export type DescriptionFormValues = Omit<Description, "schemaVersion" | "updatedAt">;

/** What the values worksheet form hands `saveValues` — everything but bookkeeping. */
type ValuesFormValues = Pick<Values, "ratings" | "others">;

/** What the Goals page hands `saveGoals` — everything but bookkeeping. */
type GoalsFormValues = Pick<Goals, "goals" | "realityCheck">;

/** The parts of an assessment each step saves on its own. */
type AssessmentPart = Partial<Pick<Assessment, "assessedOn" | "answers" | "records" | "responses" | "review" | "summary">>;

/**
 * One map as the maps form hands it to `saveMaps`: its caption, either new
 * file bytes (PNG, JPEG or PDF) or `"keep"` for the file it already has, and
 * for a PDF, which page it shows.
 */
interface MapChange {
  id: string;
  caption: string;
  image: Uint8Array | "keep";
  page: number;
}

/**
 * The property's photos, read from their sidecars in `photos/`. A sidecar
 * that can't be read is listed apart, so one bad file never hides the rest
 * (see docs/photos.md).
 */
/** A file as the user adds it, before it's copied into the plan folder. */
export interface NewAttachment {
  bytes: Uint8Array;
  /** The name it came with: "Lab Results 0912.pdf". */
  name: string;
  places: Place[];
  /** A PDF's text, read before adding (pdf.js isn't loaded in the store). */
  text: string;
}

type AttachmentChanges = Partial<Pick<Attachment, "title" | "category" | "date" | "notes" | "places">>;


export interface PhotoLibrary {
  photos: Photo[];
  unreadable: { sidecar: string; error: StorageError }[];
}

/**
 * A photo as the user adds it: the file's bytes (JPEG, PNG or HEIC) and
 * what's known about it. The date comes from the caller — the feature reads
 * the camera's date (`exifDate`) before handing it over.
 */
export interface NewPhoto {
  bytes: Uint8Array;
  takenOn: PlanDate | null;
  caption: string;
  places: Place[];
  /** The name the file came with, e.g. "barn scan.jpg" — describes the photo when nothing else does. */
  originalName?: string;
}

/** The parts of a saved photo that can change; its file never does. */
export type PhotoChanges = Partial<Pick<Photo, "takenOn" | "caption" | "places" | "tags">>;

interface PlanActions {
  /**
   * Loads one property — `propertyId` if given, otherwise the first one in
   * `groundwork.json` — with its cover info and the rest of its plan.
   * `status` ends up `"needs-property"` rather than `"error"` when the plan
   * folder has no property yet — that's the expected state for a brand new
   * plan folder, not a failure (see `saveProperty`, and the onboarding
   * property-creation step that calls it). Asking for a `propertyId` the
   * index doesn't list is an error.
   */
  openPlan: (adapter: StorageAdapter, propertyId?: string) => Promise<void>;
  /**
   * Rewrites `pendingMigrations`' files in their new shape, then opens the
   * plan again. `adapter` must be the writable one. On a failure the plan
   * stays as it was, read-only, and the error is returned.
   */
  applyMigrations: (adapter: StorageAdapter) => Promise<{ ok: true } | { ok: false; error: StorageError }>;
  /**
   * Creates the property on first save, or updates it on every save after —
   * there's no separate "create" action. Also keeps this property's entry
   * in `groundwork.json` in sync so its name never goes stale, leaving every
   * other property's entry as it was. Resolves `true` on success.
   */
  saveProperty: (adapter: StorageAdapter, values: PropertyFormValues) => Promise<boolean>;
  /**
   * Closes the open property (without touching disk) so the next
   * `saveProperty` creates a new one alongside the existing ones, rather
   * than overwriting the open one. Leaves `status` at `"needs-property"`,
   * the same state a brand new plan folder is in.
   */
  startNewProperty: () => void;
  /** Saves the property description. Updates `description` and `descriptionSaveStatus` as it goes. */
  saveDescription: (adapter: StorageAdapter, parts: DescriptionFormValues) => Promise<boolean>;
  /**
   * Saves the property's maps as the complete, ordered list given — a map
   * left out is removed. Writes any new images first (each under a new file
   * name), then maps.json, and only then deletes images maps.json no longer
   * lists. Resolves `true` on
   * success.
   */
  saveMaps: (adapter: StorageAdapter, maps: MapChange[]) => Promise<boolean>;
  /**
   * Saves which guidelines apply to this property, in order (to
   * property.json). Resolves `true` on success.
   */
  chooseAssessments: (adapter: StorageAdapter, guidelines: GuidelineId[]) => Promise<boolean>;
  /**
   * Saves one step of a guideline's assessment: `part` replaces those parts
   * of what's saved, leaving the rest as it was. Resolves `true` on success.
   */
  saveAssessment: (adapter: StorageAdapter, guideline: GuidelineId, part: AssessmentPart) => Promise<boolean>;
  /**
   * Saves the management zones, in the order given. A zone left out is also
   * taken out of any photo's places.
   */
  saveZones: (adapter: StorageAdapter, zones: Zones["zones"]) => Promise<boolean>;
  /**
   * Saves the photo points as the complete, ordered list given. A point left
   * out is also taken out of its photos' places; the photos stay. Resolves
   * `true` on success.
   */
  savePhotoPoints: (adapter: StorageAdapter, points: PhotoPoint[]) => Promise<boolean>;
  /**
   * Adds photos to the plan: each file under a new readable name (never
   * overwriting one), then its sidecar. Refuses the whole batch, writing
   * nothing, if any file isn't JPEG, PNG or HEIC. If one fails part way, the
   * ones before it stay added. Resolves to the photos added.
   */
  addPhotos: (adapter: StorageAdapter, photos: NewPhoto[]) => Promise<Photo[]>;
  /** Saves changes to one photo's sidecar, leaving every other photo's file alone. Resolves `true` on success. */
  updatePhoto: (adapter: StorageAdapter, id: string, changes: PhotoChanges) => Promise<boolean>;
  /**
   * Deletes a photo from the plan: its sidecar first (from then on the photo
   * is gone), then its file. Resolves `true` on success.
   */
  deletePhoto: (adapter: StorageAdapter, id: string) => Promise<boolean>;
  /** Saves the major goals and reality check. Resolves `true` on success. */
  saveGoals: (adapter: StorageAdapter, values: GoalsFormValues) => Promise<boolean>;
  /**
   * Saves the actions as the complete, ordered list given — an action left
   * out is removed, and order is priority. Resolves `true` on success.
   */
  saveActions: (adapter: StorageAdapter, actions: Action[]) => Promise<boolean>;
  /** Saves the annual reviews, newest year first. Resolves `true` on success. */
  saveReviews: (adapter: StorageAdapter, reviews: AnnualReview[]) => Promise<boolean>;
  /** Saves the field notes, newest first. Resolves `true` on success. */
  saveNotes: (adapter: StorageAdapter, notes: FieldNote[]) => Promise<boolean>;
  /** Saves the contacts, sorted by name. Resolves `true` on success. */
  saveContacts: (adapter: StorageAdapter, contacts: Contact[]) => Promise<boolean>;
  /** Saves the user's references and their changes to program links. Resolves `true` on success. */
  saveReferences: (adapter: StorageAdapter, values: Pick<References, "references" | "programLinks">) => Promise<boolean>;
  /**
   * Copies files into the plan folder's `attachments/`, each with its sidecar
   * — file first, then sidecar, as photos are. Titled from the name each came
   * with, dated today, category Other. Resolves the ones added.
   */
  addAttachments: (adapter: StorageAdapter, files: NewAttachment[]) => Promise<Attachment[]>;
  /** Saves changes to one attachment's sidecar. Resolves `true` on success. */
  updateAttachment: (adapter: StorageAdapter, id: string, changes: AttachmentChanges) => Promise<boolean>;
  /** Deletes an attachment: its sidecar first (from then on it's gone), then its file. */
  deleteAttachment: (adapter: StorageAdapter, id: string) => Promise<boolean>;
  /** Saves the values worksheet. Updates `values` and `valuesSaveStatus` as it goes. */
  saveValues: (adapter: StorageAdapter, answers: ValuesFormValues) => Promise<boolean>;
  /** Saves new Vision content. Updates `vision` and `saveStatus` as it goes. */
  saveVision: (adapter: StorageAdapter, html: string) => Promise<boolean>;
  /** Back to the pre-`openPlan` state — used when switching plan folders, and between tests. */
  reset: () => void;
}

const initialState: PlanState = {
  status: "idle",
  error: null,
  propertyId: null,
  property: null,
  ...NO_CONTENT,
  saves: IDLE_SAVES,
  generation: 0,
  newerVersion: null,
  pendingMigrations: [],
};

/** The error a save reports when there's no open property to save into. */
function noPropertyError(path: string): StorageError {
  return ioError(path, new Error("No property is open yet."));
}

export const usePlanStore = create<PlanState & PlanActions>((set, get) => {
  /** Sets one section's save status, leaving the others as they are. */
  function setSave(section: SaveSection, save: SectionSave, extra: Partial<PlanState> = {}) {
    if (save.status === "error" && save.error) log.error(`Couldn't save ${section}.`, save.error);
    set({ ...extra, saves: { ...get().saves, [section]: save } });
  }

  /** The plan couldn't be opened: shown on screen, and recorded in the problem log (docs/logging.md). */
  function openFailed(error: StorageError) {
    log.error("Couldn't open the plan.", error);
    set({ status: "error", error });
  }

  /** Marks `section` as saving and returns the plan generation it started in. */
  function startSave(section: SaveSection): number {
    setSave(section, { status: "saving", error: null });
    return get().generation;
  }

  /**
   * Ends a save: `error`, or saved with `extra` applied. Does nothing — and
   * reports failure — if another plan has been opened since `generation`.
   */
  function finishSave(
    generation: number,
    section: SaveSection,
    error: StorageError | null,
    extra: Partial<PlanState> = {},
  ): boolean {
    if (get().generation !== generation) return false;
    if (error) {
      setSave(section, { status: "error", error });
      return false;
    }
    setSave(section, { status: "saved", error: null }, extra);
    return true;
  }

  /** Reports that there's no open property to save into. */
  function noProperty(section: SaveSection, path: string): false {
    setSave(section, { status: "error", error: noPropertyError(path) });
    return false;
  }

  /** Writes one whole file of the open property and, once it's written, shows it. */
  async function saveFile<K extends keyof PropertyContent>(
    adapter: StorageAdapter,
    section: SaveSection,
    key: K,
    path: string,
    schema: z.ZodType<PropertyContent[K]>,
    value: PropertyContent[K],
  ): Promise<boolean> {
    const generation = startSave(section);
    const result = await adapter.writeJson(path, schema, value);
    return finishSave(generation, section, result.ok ? null : result.error, { [key]: value } as Partial<PlanState>);
  }

  /**
   * Takes what a save removed out of everything that pointed at it: places on
   * photos, attachments and field notes; ids on actions, photo points and
   * annual reviews (docs/audit-2026-12.md, A-12). Runs after the save itself,
   * and stops once another plan has opened. A file that can't be rewritten
   * keeps pointing at nothing, which the screens ignore: logged, not an error.
   */
  async function forget(adapter: StorageAdapter, propertyId: string, gone: Gone, generation: number) {
    const current = () => get().generation === generation;
    const places = new Set<Place>([
      ...(gone.zones ?? []).map(place.zone),
      ...(gone.points ?? []).map(place.point),
      ...(gone.notes ?? []).map(place.note),
      ...(gone.actions ?? []).map(place.action),
    ]);
    const named = (list: Place[]) => list.some((p) => places.has(p));
    const kept = (list: Place[]) => list.filter((p) => !places.has(p));
    const now = () => new Date().toISOString();

    for (const photo of get().photos?.photos ?? []) {
      if (!current()) return;
      if (!named(photo.places)) continue;
      const updated: Photo = { ...photo, places: kept(photo.places) };
      const written = await writeSidecar(adapter, propertyId, updated);
      if (!written.ok) log.warn("Couldn't take a removed place out of a photo.", written.error);
      const library = get().photos;
      if (written.ok && library && current()) set({ photos: replacePhoto(library, updated) });
    }

    for (const attachment of get().attachments?.attachments ?? []) {
      if (!current()) return;
      if (!named(attachment.places)) continue;
      const updated: Attachment = { ...attachment, places: kept(attachment.places) };
      const written = await writeAttachmentSidecar(adapter, propertyId, updated);
      if (!written.ok) log.warn("Couldn't take a removed place out of an attachment.", written.error);
      const library = get().attachments;
      if (written.ok && library && current()) {
        set({ attachments: { ...library, attachments: library.attachments.map((a) => (a.id === updated.id ? updated : a)) } });
      }
    }

    const notes = get().notes;
    if (current() && notes?.notes.some((note) => named(note.places))) {
      const notesList = notes.notes.map((note) => (named(note.places) ? { ...note, places: kept(note.places) } : note));
      await saveFile(adapter, "notes", "notes", notesPath(propertyId), NotesSchema, { ...notes, notes: notesList, updatedAt: now() });
    }

    const actions = get().actions;
    const actionsList = actions?.actions.map((action) => {
      const zoneIds = without(action.zoneIds, gone.zones);
      const goalIds = without(action.goalIds, gone.goals);
      const contactIds = without(action.contactIds, gone.contacts);
      const pointIds = without(action.monitoring.pointIds, gone.points);
      if (zoneIds === action.zoneIds && goalIds === action.goalIds && contactIds === action.contactIds && pointIds === action.monitoring.pointIds) {
        return action;
      }
      return { ...action, zoneIds, goalIds, contactIds, monitoring: { ...action.monitoring, pointIds } };
    });
    if (current() && actions && actionsList && actionsList.some((action, i) => action !== actions.actions[i])) {
      await saveFile(adapter, "actions", "actions", actionsPath(propertyId), ActionsSchema, { ...actions, actions: actionsList, updatedAt: now() });
    }

    const photoPoints = get().photoPoints;
    const pointsList = photoPoints?.points.map((point) => {
      const zoneIds = without(point.zoneIds, gone.zones);
      return zoneIds === point.zoneIds ? point : { ...point, zoneIds };
    });
    if (current() && photoPoints && pointsList && pointsList.some((point, i) => point !== photoPoints.points[i])) {
      await saveFile(adapter, "photoPoints", "photoPoints", photoPointsPath(propertyId), PhotoPointsSchema, {
        ...photoPoints,
        points: pointsList,
        updatedAt: now(),
      });
    }

    const reviews = get().reviews;
    const reviewsList = reviews?.reviews.map((review) => {
      const focusActionIds = without(review.focusActionIds, gone.actions);
      return focusActionIds === review.focusActionIds ? review : { ...review, focusActionIds };
    });
    if (current() && reviews && reviewsList && reviewsList.some((review, i) => review !== reviews.reviews[i])) {
      await saveFile(adapter, "reviews", "reviews", reviewsPath(propertyId), ReviewsSchema, { ...reviews, reviews: reviewsList, updatedAt: now() });
    }
  }

  return {
    ...initialState,

    async openPlan(adapter, requestedId) {
      const generation = get().generation + 1;
      set({ generation, status: "loading", error: null, newerVersion: null, pendingMigrations: [] });
      const current = () => get().generation === generation;

      const index = await loadIndex(adapter);
      if (!current()) return;
      if (!index.ok) {
        openFailed(index.error);
        return;
      }
      const entries = index.value?.properties ?? [];

      let propertyId: string | null;
      if (requestedId === undefined) {
        propertyId = entries[0]?.id ?? null;
      } else if (entries.some((entry) => entry.id === requestedId)) {
        propertyId = requestedId;
      } else {
        openFailed({
          code: "not-found",
          message: `This plan folder has no property with id "${requestedId}".`,
        });
        return;
      }

      if (!propertyId) {
        set({ status: "needs-property", error: null, propertyId: null, property: null, ...NO_CONTENT });
        return;
      }

      const propertyResult = await adapter.readJson(propertyPath(propertyId), PropertySchema);
      if (!current()) return;
      if (!propertyResult.ok) {
        if (propertyResult.error.code === "not-found") {
          // The index knows this property's id but its file is missing —
          // recoverable the same way a brand new plan folder is: send it
          // through property creation again, reusing this id.
          set({ status: "needs-property", error: null, propertyId, property: null, ...NO_CONTENT });
          return;
        }
        openFailed(propertyResult.error);
        return;
      }

      const content = await loadPropertyContent(adapter, propertyId);
      if (!current()) return;
      if (!content.ok) {
        openFailed(content.error);
        return;
      }

      // A newer Groundwork opened this plan last: show it, but read-only.
      // Otherwise note that this version has opened it (A-04).
      const recorded = index.value?.appVersion;
      const newerVersion = recorded && isNewerVersion(recorded, APP_VERSION) ? recorded : null;

      // Older-shaped files make the plan read-only until the person updates it;
      // a plan a newer Groundwork opened is never migrated (docs/migrations.md).
      let pendingMigrations: PendingMigration[] = [];
      if (!newerVersion) {
        const found = await findPendingMigrations(adapter, entries.map((entry) => entry.id));
        if (!current()) return;
        if (!found.ok) {
          openFailed(found.error);
          return;
        }
        pendingMigrations = found.value;
      }

      if (!newerVersion && index.value && recorded !== APP_VERSION) {
        const stamped = await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
          ...index.value,
          appVersion: APP_VERSION,
        });
        if (!stamped.ok) log.warn("Couldn't note this version in groundwork.json.", stamped.error);
        if (!current()) return;
      }

      set({
        status: "ready",
        error: null,
        propertyId,
        property: propertyResult.value,
        newerVersion,
        pendingMigrations,
        ...content.value,
      });
    },

    async applyMigrations(adapter) {
      const { generation, pendingMigrations, propertyId } = get();
      const applied = await applyMigrations(adapter, pendingMigrations);
      const ids = [...new Set(pendingMigrations.map((pending) => pending.migrationId))].join(", ");
      if (!applied.ok) {
        log.error(`Couldn't update the plan's files (${ids}).`, applied.error);
        return applied;
      }
      log.info(`Updated the plan's files (${ids}).`);
      if (get().generation !== generation) return { ok: true };
      // Saves refused while the plan waited on the update no longer apply.
      set({ saves: IDLE_SAVES });
      await get().openPlan(adapter, propertyId ?? undefined);
      return { ok: true };
    },

    async saveProperty(adapter, values) {
      const id = get().propertyId ?? crypto.randomUUID();
      const now = new Date().toISOString();
      const property: Property = {
        schemaVersion: 1,
        id,
        createdAt: get().property?.createdAt ?? now,
        updatedAt: now,
        assessments: get().property?.assessments ?? [],
        ...values,
      };

      const generation = startSave("property");

      // Read the index before writing anything: if it's unreadable, fail now
      // rather than leave a property.json the index doesn't know about.
      const index = await loadIndex(adapter);
      if (!index.ok) return finishSave(generation, "property", index.error);

      const writtenProperty = await adapter.writeJson(propertyPath(id), PropertySchema, property);
      if (!writtenProperty.ok) return finishSave(generation, "property", writtenProperty.error);

      const entries = index.value?.properties ?? [];
      const entry: PropertyIndexEntry = { id, name: property.name };
      const properties = entries.some((existing) => existing.id === id)
        ? entries.map((existing) => (existing.id === id ? entry : existing))
        : [...entries, entry];
      const updatedIndex: GroundworkIndex = { schemaVersion: 1, appVersion: APP_VERSION, properties };
      const writtenIndex = await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, updatedIndex);
      if (!writtenIndex.ok) return finishSave(generation, "property", writtenIndex.error);

      // First save (onboarding): nothing else about this property has been loaded yet.
      let content = loadedContent(get());
      if (!content) {
        const loaded = await loadPropertyContent(adapter, id);
        if (!loaded.ok) return finishSave(generation, "property", loaded.error);
        content = loaded.value;
      }

      return finishSave(generation, "property", null, {
        status: "ready",
        error: null,
        propertyId: id,
        property,
        ...content,
      });
    },

    async saveDescription(adapter, parts) {
      const { propertyId } = get();
      if (!propertyId) return noProperty("description", descriptionPath("<none>"));
      const description: Description = { schemaVersion: 1, ...parts, updatedAt: new Date().toISOString() };
      return saveFile(adapter, "description", "description", descriptionPath(propertyId), DescriptionSchema, description);
    },

    async saveMaps(adapter, changes) {
      const { propertyId, maps: current } = get();
      if (!propertyId || !current) return noProperty("maps", mapsPath("<none>"));

      const generation = startSave("maps");
      const entries: MapEntry[] = [];
      for (const change of changes) {
        if (change.image === "keep") {
          const existing = current.maps.find((map) => map.id === change.id);
          if (!existing) {
            return finishSave(generation, "maps", { code: "not-found", message: "One of the maps has no image." });
          }
          entries.push({
            id: change.id,
            image: existing.image,
            caption: change.caption,
            page: isPdfMap(existing.image) ? change.page : 1,
          });
          continue;
        }
        const extension = mapImageExtension(change.image);
        if (!extension) {
          return finishSave(generation, "maps", {
            code: "schema-validation",
            message: "A map has to be a PNG, JPEG or PDF file.",
          });
        }
        // A fresh name for every image written, so a replacement never
        // overwrites the file maps.json still points at until it's saved.
        const image = `${crypto.randomUUID()}.${extension}`;
        const written = await adapter.writeBinary(mapImagePath(propertyId, image), change.image);
        if (!written.ok) return finishSave(generation, "maps", written.error);
        entries.push({ id: change.id, image, caption: change.caption, page: extension === "pdf" ? change.page : 1 });
      }

      const maps: Maps = { schemaVersion: 1, maps: entries, updatedAt: new Date().toISOString() };
      const result = await adapter.writeJson(mapsPath(propertyId), MapsSchema, maps);
      if (!result.ok) return finishSave(generation, "maps", result.error);

      // maps.json no longer lists these, so they're safe to remove. If that
      // fails the plan is still correct — there's just a stray file.
      const kept = new Set(entries.map((entry) => entry.image));
      for (const old of current.maps) {
        if (kept.has(old.image)) continue;
        const removed = await adapter.remove(mapImagePath(propertyId, old.image));
        if (!removed.ok) log.warn("Couldn't remove a map image that's no longer used.", removed.error);
      }

      return finishSave(generation, "maps", null, { maps });
    },

    async chooseAssessments(adapter, guidelines) {
      const { propertyId, property } = get();
      if (!propertyId || !property) return noProperty("choices", propertyPath("<none>"));
      const generation = startSave("choices");
      const updated: Property = { ...property, assessments: guidelines, updatedAt: new Date().toISOString() };
      const result = await adapter.writeJson(propertyPath(propertyId), PropertySchema, updated);
      return finishSave(generation, "choices", result.ok ? null : result.error, { property: updated });
    },

    async saveAssessment(adapter, guideline, part) {
      const { propertyId, assessments } = get();
      if (!propertyId || !assessments) return noProperty("assessment", assessmentPath("<none>", guideline));
      const generation = startSave("assessment");
      const assessment: Assessment = {
        ...assessments[guideline],
        ...part,
        updatedAt: new Date().toISOString(),
      };
      const result = await adapter.writeJson(assessmentPath(propertyId, guideline), AssessmentSchema, assessment);
      if (!result.ok) return finishSave(generation, "assessment", result.error);
      const latest = get().assessments ?? assessments;
      return finishSave(generation, "assessment", null, { assessments: { ...latest, [guideline]: assessment } });
    },

    async saveZones(adapter, zoneList) {
      const { propertyId, zones: before } = get();
      if (!propertyId) return noProperty("zones", zonesPath("<none>"));
      const generation = get().generation;
      const zones: Zones = { schemaVersion: 1, zones: zoneList, updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "zones", "zones", zonesPath(propertyId), ZonesSchema, zones))) return false;
      await forget(adapter, propertyId, { zones: removedIds(before?.zones ?? [], zoneList) }, generation);
      return true;
    },

    async savePhotoPoints(adapter, pointList) {
      const { propertyId, photoPoints: current } = get();
      if (!propertyId || !current) return noProperty("photoPoints", photoPointsPath("<none>"));
      const generation = get().generation;
      const photoPoints: PhotoPoints = { schemaVersion: 1, points: pointList, updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "photoPoints", "photoPoints", photoPointsPath(propertyId), PhotoPointsSchema, photoPoints))) {
        return false;
      }
      await forget(adapter, propertyId, { points: removedIds(current.points, pointList) }, generation);
      return true;
    },

    async addPhotos(adapter, newPhotos) {
      const { propertyId, photos: library, photoPoints } = get();
      if (!propertyId || !library || !photoPoints) {
        noProperty("photos", photosDir("<none>"));
        return [];
      }

      const extensions = newPhotos.map((photo) => photoExtension(photo.bytes));
      if (extensions.some((extension) => extension === null)) {
        setSave("photos", {
          status: "error",
          error: { code: "schema-validation", message: "Photos have to be JPEG, PNG or HEIC files." },
        });
        return [];
      }

      const generation = startSave("photos");
      const taken = new Set(library.photos.map((photo) => photo.file));
      const added: Photo[] = [];
      let failure: StorageError | null = null;

      for (const [i, newPhoto] of newPhotos.entries()) {
        // The photo point's name describes a photo best; failing that, its caption, then the name it came with.
        const pointId = newPhoto.places.find((p) => p.startsWith("point:"))?.slice("point:".length);
        const description =
          photoPoints.points.find((point) => point.id === pointId)?.name ??
          (newPhoto.caption.trim() || (newPhoto.originalName ?? "").replace(/\.[^.]*$/, ""));
        const named = await unusedName(adapter, propertyId, taken, (id) =>
          photoFileName(id, newPhoto.takenOn, description, extensions[i]!),
        );
        if (!named.ok) {
          failure = named.error;
          break;
        }
        const photo: Photo = {
          schemaVersion: 1,
          id: named.value.id,
          file: named.value.file,
          takenOn: newPhoto.takenOn,
          caption: newPhoto.caption,
          places: [...new Set(newPhoto.places)],
          tags: [],
          addedAt: new Date().toISOString(),
        };

        const written = await adapter.writeBinary(photoPath(propertyId, photo.file), newPhoto.bytes);
        if (!written.ok) {
          failure = written.error;
          break;
        }
        const sidecar = await adapter.writeJson(photoPath(propertyId, photoSidecarName(photo.file)), PhotoSchema, photo);
        if (!sidecar.ok) {
          // Without its sidecar the file isn't part of the plan; don't leave it behind.
          const removed = await adapter.remove(photoPath(propertyId, photo.file));
          if (!removed.ok) log.warn("Couldn't remove a photo whose sidecar wasn't written.", removed.error);
          failure = sidecar.error;
          break;
        }
        taken.add(photo.file);
        added.push(photo);
      }

      if (get().generation !== generation) return [];
      const latest = get().photos ?? library;
      const shown = { photos: { ...latest, photos: [...latest.photos, ...added] } };
      setSave("photos", failure ? { status: "error", error: failure } : { status: "saved", error: null }, shown);
      return added;
    },

    async updatePhoto(adapter, id, changes) {
      const { propertyId, photos: library } = get();
      const existing = library?.photos.find((photo) => photo.id === id);
      if (!propertyId || !library || !existing) return noProperty("photos", photosDir("<none>"));

      const generation = startSave("photos");
      const photo: Photo = { ...existing, ...changes };
      if (changes.places) photo.places = [...new Set(changes.places)];
      const result = await writeSidecar(adapter, propertyId, photo);
      if (!result.ok) return finishSave(generation, "photos", result.error);
      return finishSave(generation, "photos", null, { photos: replacePhoto(get().photos ?? library, photo) });
    },

    async deletePhoto(adapter, id) {
      const { propertyId, photos: library } = get();
      const existing = library?.photos.find((photo) => photo.id === id);
      if (!propertyId || !library || !existing) return noProperty("photos", photosDir("<none>"));

      const generation = startSave("photos");
      const sidecar = await adapter.remove(photoPath(propertyId, photoSidecarName(existing.file)));
      if (!sidecar.ok) return finishSave(generation, "photos", sidecar.error);
      // The photo is out of the plan now. If the file stays, it's only a stray file.
      const file = await adapter.remove(photoPath(propertyId, existing.file));
      if (!file.ok) log.warn("Couldn't remove a deleted photo's file.", file.error);

      const latest = get().photos ?? library;
      return finishSave(generation, "photos", null, {
        photos: { ...latest, photos: latest.photos.filter((photo) => photo.id !== id) },
      });
    },

    async saveGoals(adapter, values) {
      const { propertyId, goals: before } = get();
      if (!propertyId) return noProperty("goals", goalsPath("<none>"));
      const generation = get().generation;
      const goals: Goals = { schemaVersion: 1, ...values, updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "goals", "goals", goalsPath(propertyId), GoalsSchema, goals))) return false;
      await forget(adapter, propertyId, { goals: removedIds(before?.goals ?? [], goals.goals) }, generation);
      return true;
    },

    async saveActions(adapter, actionList) {
      const { propertyId, actions: before } = get();
      if (!propertyId) return noProperty("actions", actionsPath("<none>"));
      const generation = get().generation;
      const actions: Actions = { schemaVersion: 1, actions: actionList, updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "actions", "actions", actionsPath(propertyId), ActionsSchema, actions))) return false;
      await forget(adapter, propertyId, { actions: removedIds(before?.actions ?? [], actionList) }, generation);
      return true;
    },

    async saveReviews(adapter, reviewList) {
      const { propertyId } = get();
      if (!propertyId) return noProperty("reviews", reviewsPath("<none>"));
      const reviews: Reviews = {
        schemaVersion: 1,
        reviews: [...reviewList].sort((a, b) => b.year - a.year),
        updatedAt: new Date().toISOString(),
      };
      return saveFile(adapter, "reviews", "reviews", reviewsPath(propertyId), ReviewsSchema, reviews);
    },

    async saveNotes(adapter, noteList) {
      const { propertyId, notes: before } = get();
      if (!propertyId) return noProperty("notes", notesPath("<none>"));
      const generation = get().generation;
      const notes: Notes = { schemaVersion: 1, notes: newestNotesFirst(noteList), updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "notes", "notes", notesPath(propertyId), NotesSchema, notes))) return false;
      await forget(adapter, propertyId, { notes: removedIds(before?.notes ?? [], noteList) }, generation);
      return true;
    },

    async saveContacts(adapter, contactList) {
      const { propertyId, contacts: before } = get();
      if (!propertyId) return noProperty("contacts", contactsPath("<none>"));
      const generation = get().generation;
      const contacts: Contacts = { schemaVersion: 1, contacts: byName(contactList), updatedAt: new Date().toISOString() };
      if (!(await saveFile(adapter, "contacts", "contacts", contactsPath(propertyId), ContactsSchema, contacts))) return false;
      await forget(adapter, propertyId, { contacts: removedIds(before?.contacts ?? [], contactList) }, generation);
      return true;
    },

    async saveReferences(adapter, values) {
      const { propertyId } = get();
      if (!propertyId) return noProperty("references", referencesPath("<none>"));
      const references: References = { schemaVersion: 1, ...values, updatedAt: new Date().toISOString() };
      return saveFile(adapter, "references", "references", referencesPath(propertyId), ReferencesSchema, references);
    },

    async addAttachments(adapter, files) {
      const { propertyId, attachments: library } = get();
      if (!propertyId || !library) {
        noProperty("attachments", attachmentsDir("<none>"));
        return [];
      }
      const extensions = files.map((file) => attachmentExtension(file.name));
      if (extensions.some((extension) => extension === null)) {
        setSave("attachments", {
          status: "error",
          error: {
            code: "schema-validation",
            message: "That kind of file can't be attached. PDFs, images, Office documents, spreadsheets, text and CSV can.",
          },
        });
        return [];
      }

      const generation = startSave("attachments");
      const ensured = await adapter.ensureDir(attachmentsDir(propertyId));
      if (!ensured.ok) {
        finishSave(generation, "attachments", ensured.error);
        return [];
      }
      const taken = new Set(library.attachments.map((a) => a.file));
      const added: Attachment[] = [];
      let failure: StorageError | null = null;
      const now = new Date();
      const today = { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };

      for (const [i, file] of files.entries()) {
        const extension = extensions[i]!;
        const title = titleFromFileName(file.name);
        const named = await unusedAttachmentName(adapter, propertyId, taken, (id) => attachmentFileName(id, today, title, extension));
        if (!named.ok) {
          failure = named.error;
          break;
        }
        const written = await adapter.writeBinary(attachmentPath(propertyId, named.value.file), file.bytes);
        if (!written.ok) {
          failure = written.error;
          break;
        }
        const attachment: Attachment = {
          schemaVersion: 1,
          id: named.value.id,
          file: named.value.file,
          title,
          category: "other",
          date: today,
          notes: "",
          places: [...new Set(file.places)],
          originalName: file.name,
          size: file.bytes.length,
          type: ATTACHMENT_TYPES[extension],
          text: file.text,
          addedAt: now.toISOString(),
        };
        const sidecar = await writeAttachmentSidecar(adapter, propertyId, attachment);
        if (!sidecar.ok) {
          const removed = await adapter.remove(attachmentPath(propertyId, attachment.file));
          if (!removed.ok) log.warn("Couldn't remove an attachment whose sidecar wasn't written.", removed.error);
          failure = sidecar.error;
          break;
        }
        taken.add(attachment.file);
        added.push(attachment);
      }

      if (get().generation !== generation) return [];
      const latest = get().attachments ?? library;
      const shown = { attachments: { ...latest, attachments: [...latest.attachments, ...added] } };
      setSave("attachments", failure ? { status: "error", error: failure } : { status: "saved", error: null }, shown);
      return added;
    },

    async updateAttachment(adapter, id, changes) {
      const { propertyId, attachments: library } = get();
      const existing = library?.attachments.find((a) => a.id === id);
      if (!propertyId || !library || !existing) return noProperty("attachments", attachmentsDir("<none>"));
      const generation = startSave("attachments");
      const attachment: Attachment = { ...existing, ...changes };
      if (changes.places) attachment.places = [...new Set(changes.places)];
      const result = await writeAttachmentSidecar(adapter, propertyId, attachment);
      if (!result.ok) return finishSave(generation, "attachments", result.error);
      const latest = get().attachments ?? library;
      return finishSave(generation, "attachments", null, {
        attachments: { ...latest, attachments: latest.attachments.map((a) => (a.id === id ? attachment : a)) },
      });
    },

    async deleteAttachment(adapter, id) {
      const { propertyId, attachments: library } = get();
      const existing = library?.attachments.find((a) => a.id === id);
      if (!propertyId || !library || !existing) return noProperty("attachments", attachmentsDir("<none>"));
      const generation = startSave("attachments");
      const sidecar = await adapter.remove(attachmentPath(propertyId, attachmentSidecarName(existing.file)));
      if (!sidecar.ok) return finishSave(generation, "attachments", sidecar.error);
      const file = await adapter.remove(attachmentPath(propertyId, existing.file));
      if (!file.ok) log.warn("Couldn't remove a deleted attachment's file.", file.error);
      const latest = get().attachments ?? library;
      return finishSave(generation, "attachments", null, {
        attachments: { ...latest, attachments: latest.attachments.filter((a) => a.id !== id) },
      });
    },

    async saveValues(adapter, answers) {
      const { propertyId } = get();
      if (!propertyId) return noProperty("values", valuesPath("<none>"));
      const values: Values = { schemaVersion: 1, ...answers, updatedAt: new Date().toISOString() };
      return saveFile(adapter, "values", "values", valuesPath(propertyId), ValuesSchema, values);
    },

    async saveVision(adapter, html) {
      const { propertyId } = get();
      if (!propertyId) return noProperty("vision", visionPath("<none>"));
      const vision: Vision = { schemaVersion: 1, html, updatedAt: new Date().toISOString() };
      return saveFile(adapter, "vision", "vision", visionPath(propertyId), VisionSchema, vision);
    },

    startNewProperty() {
      set({
        status: "needs-property",
        error: null,
        propertyId: null,
        property: null,
        ...NO_CONTENT,
        saves: IDLE_SAVES,
        generation: get().generation + 1,
        newerVersion: null,
        pendingMigrations: [],
      });
    },

    reset() {
      set({ ...initialState, generation: get().generation + 1 });
    },
  };
});

/** The open property's content, if every part of it has loaded. */
function loadedContent(state: ContentState): PropertyContent | null {
  const {
    vision,
    values,
    description,
    maps,
    zones,
    photoPoints,
    photos,
    assessments,
    goals,
    actions,
    reviews,
    notes,
    contacts,
    references,
    attachments,
  } = state;
  if (
    !vision ||
    !values ||
    !description ||
    !maps ||
    !zones ||
    !photoPoints ||
    !photos ||
    !assessments ||
    !goals ||
    !actions ||
    !reviews ||
    !notes ||
    !contacts ||
    !references ||
    !attachments
  )
    return null;
  return {
    vision,
    values,
    description,
    maps,
    zones,
    photoPoints,
    photos,
    assessments,
    goals,
    actions,
    reviews,
    notes,
    contacts,
    references,
    attachments,
  };
}

/**
 * Whether the plan in `adapter` opens, without touching the open plan: the
 * same reads `openPlan` makes, for every property. A restored backup has to
 * pass this before Groundwork switches to it (docs/backup.md).
 */
export async function checkPlanFolder(
  adapter: StorageAdapter,
): Promise<{ ok: true; value: { propertyNames: string[] } } | { ok: false; error: StorageError }> {
  const index = await loadIndex(adapter);
  if (!index.ok) return index;
  const entries = index.value?.properties ?? [];
  if (entries.length === 0) {
    return { ok: false, error: { code: "not-found", message: "This plan has no property in it." } };
  }
  const propertyNames: string[] = [];
  for (const entry of entries) {
    const property = await adapter.readJson(propertyPath(entry.id), PropertySchema);
    if (!property.ok) return property;
    const content = await loadPropertyContent(adapter, entry.id);
    if (!content.ok) return content;
    propertyNames.push(property.value.name);
  }
  return { ok: true, value: { propertyNames } };
}

/** `groundwork.json` — `null`, not an error, if it doesn't exist yet. */
async function loadIndex(
  adapter: StorageAdapter,
): Promise<{ ok: true; value: GroundworkIndex | null } | { ok: false; error: StorageError }> {
  const result = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
  if (result.ok) return result;
  if (result.error.code === "not-found") return { ok: true, value: null };
  return result;
}

/** Everything about a property beyond its cover info, each defaulting to empty if not written yet. */
async function loadPropertyContent(
  adapter: StorageAdapter,
  propertyId: string,
): Promise<{ ok: true; value: PropertyContent } | { ok: false; error: StorageError }> {
  const vision = await loadOrEmpty(adapter, visionPath(propertyId), VisionSchema, emptyVision);
  if (!vision.ok) return vision;
  const values = await loadOrEmpty(adapter, valuesPath(propertyId), ValuesSchema, emptyValues);
  if (!values.ok) return values;
  const description = await loadOrEmpty(adapter, descriptionPath(propertyId), DescriptionSchema, emptyDescription);
  if (!description.ok) return description;
  const maps = await loadOrEmpty(adapter, mapsPath(propertyId), MapsSchema, emptyMaps);
  if (!maps.ok) return maps;
  const zones = await loadOrEmpty(adapter, zonesPath(propertyId), ZonesSchema, emptyZones);
  if (!zones.ok) return zones;
  const photoPoints = await loadOrEmpty(adapter, photoPointsPath(propertyId), PhotoPointsSchema, emptyPhotoPoints);
  if (!photoPoints.ok) return photoPoints;
  const photos = await loadPhotos(adapter, propertyId);
  if (!photos.ok) return photos;
  const assessments = {} as Record<GuidelineId, Assessment>;
  for (const guideline of GUIDELINE_IDS) {
    const loaded = await loadOrEmpty(adapter, assessmentPath(propertyId, guideline), AssessmentSchema, () =>
      emptyAssessment(guideline),
    );
    if (!loaded.ok) return loaded;
    assessments[guideline] = loaded.value;
  }
  const goals = await loadOrEmpty(adapter, goalsPath(propertyId), GoalsSchema, emptyGoals);
  if (!goals.ok) return goals;
  const actions = await loadOrEmpty(adapter, actionsPath(propertyId), ActionsSchema, emptyActions);
  if (!actions.ok) return actions;
  const reviews = await loadOrEmpty(adapter, reviewsPath(propertyId), ReviewsSchema, emptyReviews);
  if (!reviews.ok) return reviews;
  const notes = await loadOrEmpty(adapter, notesPath(propertyId), NotesSchema, emptyNotes);
  if (!notes.ok) return notes;
  const contacts = await loadOrEmpty(adapter, contactsPath(propertyId), ContactsSchema, emptyContacts);
  if (!contacts.ok) return contacts;
  const references = await loadOrEmpty(adapter, referencesPath(propertyId), ReferencesSchema, emptyReferences);
  if (!references.ok) return references;
  const attachments = await loadAttachments(adapter, propertyId);
  if (!attachments.ok) return attachments;
  return {
    ok: true,
    value: {
      vision: vision.value,
      values: values.value,
      description: description.value,
      maps: maps.value,
      zones: zones.value,
      photoPoints: photoPoints.value,
      photos: photos.value,
      assessments,
      goals: goals.value,
      actions: actions.value,
      reviews: reviews.value,
      notes: notes.value,
      contacts: contacts.value,
      references: references.value,
      attachments: attachments.value,
    },
  };
}

/** Reads `path`, treating a file that doesn't exist yet as `empty()` rather than an error. */
async function loadOrEmpty<T>(
  adapter: StorageAdapter,
  path: string,
  schema: z.ZodType<T>,
  empty: () => T,
): Promise<{ ok: true; value: T } | { ok: false; error: StorageError }> {
  const result = await adapter.readJson(path, schema);
  if (result.ok) return result;
  if (result.error.code === "not-found") return { ok: true, value: empty() };
  return result;
}

/**
 * Every sidecar in the property's `photos/` folder — none, not an error, if
 * the folder doesn't exist yet. A sidecar that can't be read, names a file
 * other than its own, or repeats another photo's id goes in `unreadable`.
 * Photo files without a sidecar aren't part of the plan and are skipped.
 */
async function loadPhotos(
  adapter: StorageAdapter,
  propertyId: string,
): Promise<{ ok: true; value: PhotoLibrary } | { ok: false; error: StorageError }> {
  const listing = await adapter.listDir(photosDir(propertyId));
  if (!listing.ok) {
    if (listing.error.code === "not-found") return { ok: true, value: { photos: [], unreadable: [] } };
    return listing;
  }

  const library: PhotoLibrary = { photos: [], unreadable: [] };
  const ids = new Set<string>();
  const sidecars = listing.value
    .filter((entry) => !entry.isDirectory && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();
  for (const sidecar of sidecars) {
    const read = await adapter.readJson(photoPath(propertyId, sidecar), PhotoSchema);
    if (!read.ok) {
      library.unreadable.push({ sidecar, error: read.error });
    } else if (photoSidecarName(read.value.file) !== sidecar) {
      library.unreadable.push({
        sidecar,
        error: { code: "schema-validation", message: `This sidecar describes "${read.value.file}", not its own photo.` },
      });
    } else if (ids.has(read.value.id)) {
      library.unreadable.push({
        sidecar,
        error: { code: "schema-validation", message: "Another photo already has this sidecar's id." },
      });
    } else {
      ids.add(read.value.id);
      library.photos.push(read.value);
    }
  }
  return { ok: true, value: library };
}

/** A new id and the file name it gives, checked against the names in use and the folder itself. */
async function unusedName(
  adapter: StorageAdapter,
  propertyId: string,
  taken: Set<string>,
  nameFor: (id: string) => string,
): Promise<{ ok: true; value: { id: string; file: string } } | { ok: false; error: StorageError }> {
  // Names end in four characters of a random id, so a clash is rare; a few tries settle it.
  for (let attempt = 0; attempt < 8; attempt++) {
    const id = crypto.randomUUID();
    const file = nameFor(id);
    if (taken.has(file) || taken.has(photoSidecarName(file))) continue;
    const exists = await adapter.exists(photoPath(propertyId, file));
    if (!exists.ok) return exists;
    const sidecarExists = await adapter.exists(photoPath(propertyId, photoSidecarName(file)));
    if (!sidecarExists.ok) return sidecarExists;
    if (!exists.value && !sidecarExists.value) return { ok: true, value: { id, file } };
  }
  return { ok: false, error: { code: "io-error", message: "Couldn't find an unused file name for a photo." } };
}

function writeSidecar(adapter: StorageAdapter, propertyId: string, photo: Photo) {
  return adapter.writeJson(photoPath(propertyId, photoSidecarName(photo.file)), PhotoSchema, photo);
}

function replacePhoto(library: PhotoLibrary, photo: Photo): PhotoLibrary {
  return { ...library, photos: library.photos.map((existing) => (existing.id === photo.id ? photo : existing)) };
}

/** The ids in `before` that `after` no longer has. */
function removedIds(before: { id: string }[], after: { id: string }[]): string[] {
  const kept = new Set(after.map((item) => item.id));
  return before.map((item) => item.id).filter((id) => !kept.has(id));
}

/** What a save removed, for `forget` to take out of what pointed at it. */
interface Gone {
  zones?: string[];
  points?: string[];
  goals?: string[];
  notes?: string[];
  actions?: string[];
  contacts?: string[];
}

/** `ids` without the `gone` ones: the same array when none of them is there. */
function without(ids: string[], gone: string[] | undefined): string[] {
  if (!gone?.length || !ids.some((id) => gone.includes(id))) return ids;
  return ids.filter((id) => !gone.includes(id));
}
