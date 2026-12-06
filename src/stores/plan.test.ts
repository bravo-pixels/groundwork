import { beforeEach, describe, expect, it } from "vitest";
import { InMemoryAdapter } from "@/lib/storage/InMemoryAdapter";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { GroundworkIndexSchema } from "@/lib/schema/groundworkIndex";
import { EMPTY_ACREAGE_BREAKDOWN, EMPTY_COVER, PropertySchema } from "@/lib/schema/property";
import { ActionsSchema, newAction } from "@/lib/schema/actions";
import { AssessmentSchema } from "@/lib/schema/assessment";
import { GoalsSchema } from "@/lib/schema/goals";
import { newReview, ReviewsSchema } from "@/lib/schema/reviews";
import { newNote, NotesSchema } from "@/lib/schema/notes";
import { ContactsSchema, newContact } from "@/lib/schema/contacts";
import { newReference, ReferencesSchema } from "@/lib/schema/references";
import { AttachmentSchema } from "@/lib/schema/attachment";
import { DescriptionSchema } from "@/lib/schema/description";
import { MapsSchema } from "@/lib/schema/maps";
import { ZonesSchema } from "@/lib/schema/zones";
import { PhotoSchema, place } from "@/lib/schema/photo";
import { newPhotoPoint, PhotoPointsSchema } from "@/lib/schema/photoPoints";
import { ValuesSchema } from "@/lib/schema/values";
import { VisionSchema } from "@/lib/schema/vision";
import {
  actionsPath,
  contactsPath,
  assessmentPath,
  descriptionPath,
  goalsPath,
  GROUNDWORK_INDEX_PATH,
  mapImagePath,
  mapsPath,
  photoPath,
  photoPointsPath,
  photosDir,
  zonesPath,
  notesPath,
  propertyPath,
  referencesPath,
  reviewsPath,
  valuesPath,
  visionPath,
} from "@/lib/schema/planPaths";
import { usePlanStore, type NewPhoto, type PropertyFormValues } from "./plan";

beforeEach(() => {
  usePlanStore.getState().reset();
});

const PROPERTY_FORM: PropertyFormValues = {
  name: "Cedar Creek Ranch",
  address: "123 County Rd",
  county: "Benton",
  acreage: 42.5,
  zoning: "EFU",
  specialAssessments: "Farm Use",
  notes: "",
  cover: EMPTY_COVER,
  legalDescription: "",
  location: "",
  acreageBreakdown: EMPTY_ACREAGE_BREAKDOWN,
  acreageFromZones: false,
  fireProtectionDistrict: "",
};

/** Wraps a real adapter, making writes to paths containing `failingSubstring` fail. */
function withFailingWrite(real: StorageAdapter, failingSubstring: string): StorageAdapter {
  return {
    readJson: (...args) => real.readJson(...args),
    readBinary: (...args) => real.readBinary(...args),
    writeBinary: (...args) => real.writeBinary(...args),
    remove: (...args) => real.remove(...args),
    exists: (...args) => real.exists(...args),
    listDir: (...args) => real.listDir(...args),
    ensureDir: (...args) => real.ensureDir(...args),
    writeJson: async (path, schema, data) => {
      if (path.includes(failingSubstring)) {
        return { ok: false, error: { code: "io-error", message: "simulated write failure" } };
      }
      return real.writeJson(path, schema, data);
    },
  };
}

describe("openPlan — no property yet", () => {
  it("is 'needs-property' for a completely fresh plan folder", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState()).toMatchObject({
      status: "needs-property",
      error: null,
      propertyId: null,
      property: null,
    });
  });

  it("does not write anything on its own — creation is saveProperty's job", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().openPlan(adapter);

    expect(await adapter.exists(GROUNDWORK_INDEX_PATH)).toEqual({ ok: true, value: false });
  });

  it("is 'needs-property' (reusing the existing id) when the index knows an id but its file is missing", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "existing-id", name: "Cedar Creek Ranch" }],
    });

    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState()).toMatchObject({
      status: "needs-property",
      propertyId: "existing-id",
      property: null,
    });
  });
});

describe("openPlan — returning to an existing plan folder", () => {
  it("loads the existing property and vision", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "existing-id", name: "Cedar Creek Ranch" }],
    });
    await adapter.writeJson(propertyPath("existing-id"), PropertySchema, {
      schemaVersion: 1,
      id: "existing-id",
      ...PROPERTY_FORM,
      assessments: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    await adapter.writeJson(visionPath("existing-id"), VisionSchema, {
      schemaVersion: 1,
      html: "<p>Keep the creek clean.</p>",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    await usePlanStore.getState().openPlan(adapter);

    const state = usePlanStore.getState();
    expect(state.status).toBe("ready");
    expect(state.propertyId).toBe("existing-id");
    expect(state.property?.name).toBe("Cedar Creek Ranch");
    expect(state.vision?.html).toBe("<p>Keep the creek clean.</p>");
  });

  it("defaults to an empty vision when the property has none yet", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "existing-id", name: "Cedar Creek Ranch" }],
    });
    await adapter.writeJson(propertyPath("existing-id"), PropertySchema, {
      schemaVersion: 1,
      id: "existing-id",
      ...PROPERTY_FORM,
      assessments: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().vision?.html).toBe("");
  });

  it("surfaces a schema-validation error rather than silently discarding a corrupt index", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeBinary(
      GROUNDWORK_INDEX_PATH,
      new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, properties: "not an array" })),
    );

    await usePlanStore.getState().openPlan(adapter);

    const state = usePlanStore.getState();
    expect(state.status).toBe("error");
    expect(state.error?.code).toBe("schema-validation");
  });

  it("surfaces a schema-validation error rather than silently discarding a corrupt property.json", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "existing-id", name: "Cedar Creek Ranch" }],
    });
    await adapter.writeBinary(
      propertyPath("existing-id"),
      new TextEncoder().encode(JSON.stringify({ schemaVersion: 1 })), // missing required fields
    );

    await usePlanStore.getState().openPlan(adapter);

    const state = usePlanStore.getState();
    expect(state.status).toBe("error");
    expect(state.error?.code).toBe("schema-validation");
  });
});

/** Seeds a complete property (index entry + property.json) the way a previous session would have left it. */
async function seedProperty(adapter: StorageAdapter, id: string, name: string, otherIds: string[] = []) {
  const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
  const existing = index.ok ? index.value.properties : [];
  await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
    schemaVersion: 1,
    properties: [...existing, { id, name }, ...otherIds.map((other) => ({ id: other, name: other }))],
  });
  await adapter.writeJson(propertyPath(id), PropertySchema, {
    schemaVersion: 1,
    id,
    ...PROPERTY_FORM,
    assessments: [],
    name,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });
}

describe("openPlan — choosing among several properties", () => {
  it("opens the first property in the index when none is requested", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "first", "Cedar Creek Ranch");
    await seedProperty(adapter, "second", "Oak Hollow");

    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().property?.name).toBe("Cedar Creek Ranch");
  });

  it("opens the requested property", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "first", "Cedar Creek Ranch");
    await seedProperty(adapter, "second", "Oak Hollow");
    await adapter.writeJson(visionPath("second"), VisionSchema, {
      schemaVersion: 1,
      html: "<p>Oak savanna.</p>",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });

    await usePlanStore.getState().openPlan(adapter, "second");

    const state = usePlanStore.getState();
    expect(state.status).toBe("ready");
    expect(state.propertyId).toBe("second");
    expect(state.property?.name).toBe("Oak Hollow");
    expect(state.vision?.html).toBe("<p>Oak savanna.</p>");
  });

  it("is an error to request a property the index doesn't list", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "first", "Cedar Creek Ranch");

    await usePlanStore.getState().openPlan(adapter, "nope");

    const state = usePlanStore.getState();
    expect(state.status).toBe("error");
    expect(state.error?.code).toBe("not-found");
  });
});

describe("saveProperty — first save (onboarding)", () => {
  it("creates the property, the index, and defaults an empty vision", async () => {
    const adapter = new InMemoryAdapter();
    const result = await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(result).toBe(true);
    const state = usePlanStore.getState();
    expect(state.status).toBe("ready");
    expect(state.propertyId).toBeTruthy();
    expect(state.property).toMatchObject(PROPERTY_FORM);
    expect(state.vision).toEqual({ schemaVersion: 1, html: "", updatedAt: expect.any(String) });
    expect(state.saves.property.status).toBe("saved");
  });

  it("actually writes property.json and groundwork.json", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const id = usePlanStore.getState().propertyId!;

    const onDisk = await adapter.readJson(propertyPath(id), PropertySchema);
    expect(onDisk.ok).toBe(true);
    if (onDisk.ok) expect(onDisk.value.name).toBe("Cedar Creek Ranch");

    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(index).toEqual({
      ok: true,
      value: { schemaVersion: 1, appVersion: "1.0.0", properties: [{ id, name: "Cedar Creek Ranch" }] },
    });
  });

  it("reuses the id from openPlan's 'needs-property' recovery case rather than minting a new one", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "existing-id", name: "placeholder" }],
    });
    await usePlanStore.getState().openPlan(adapter); // -> needs-property, propertyId "existing-id"

    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(usePlanStore.getState().propertyId).toBe("existing-id");
  });

  it("does not update propertyId or property if writing property.json fails", async () => {
    const real = new InMemoryAdapter();
    const adapter = withFailingWrite(real, "property.json");

    const result = await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(result).toBe(false);
    const state = usePlanStore.getState();
    expect(state.saves.property.status).toBe("error");
    expect(state.property).toBeNull();
  });

  it("surfaces an error if property.json is written but the index update fails", async () => {
    const real = new InMemoryAdapter();
    const adapter = withFailingWrite(real, "groundwork.json");

    const result = await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(result).toBe(false);
    expect(usePlanStore.getState().saves.property.status).toBe("error");
  });
});

describe("saveProperty — editing an existing property", () => {
  it("preserves the original createdAt and updates the rest", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const id = usePlanStore.getState().propertyId!;
    const originalCreatedAt = usePlanStore.getState().property!.createdAt;

    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "New Name" });

    const state = usePlanStore.getState();
    expect(state.propertyId).toBe(id); // same property, not a new one
    expect(state.property?.name).toBe("New Name");
    expect(state.property?.createdAt).toBe(originalCreatedAt);
  });

  it("keeps the index name in sync when the property's name changes", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "New Name" });

    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(index.ok).toBe(true);
    if (index.ok) expect(index.value.properties[0]?.name).toBe("New Name");
  });

  it("does not touch the already-loaded vision", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const id = usePlanStore.getState().propertyId!;
    await usePlanStore.getState().saveVision(adapter, "<p>hello</p>");

    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "New Name" });

    expect(usePlanStore.getState().vision?.html).toBe("<p>hello</p>");
    const onDisk = await adapter.readJson(visionPath(id), VisionSchema);
    expect(onDisk.ok && onDisk.value.html).toBe("<p>hello</p>");
  });
});

describe("property.json written before the cover and property-information fields", () => {
  it("opens with the new fields blank, and saving adds them without changing anything else", async () => {
    const adapter = new InMemoryAdapter();
    const original = {
      schemaVersion: 1,
      id: "old-id",
      name: "Cedar Creek Ranch",
      address: "123 County Rd",
      county: "Benton",
      acreage: 42.5,
      zoning: "EFU",
      specialAssessments: "Farm Use",
      notes: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      properties: [{ id: "old-id", name: "Cedar Creek Ranch" }],
    });
    await adapter.writeBinary(propertyPath("old-id"), new TextEncoder().encode(JSON.stringify(original)));

    await usePlanStore.getState().openPlan(adapter);
    const opened = usePlanStore.getState();
    expect(opened.status).toBe("ready");
    expect(opened.property).toMatchObject({ ...original, cover: EMPTY_COVER, location: "" });

    const bookkeeping = ["schemaVersion", "id", "createdAt", "updatedAt"];
    const form = Object.fromEntries(
      Object.entries(opened.property!).filter(([key]) => !bookkeeping.includes(key)),
    ) as PropertyFormValues;
    await usePlanStore.getState().saveProperty(adapter, { ...form, location: "Butler Creek Watershed" });

    const onDisk = await adapter.readJson(propertyPath("old-id"), PropertySchema);
    expect(onDisk.ok && onDisk.value).toMatchObject({
      ...original,
      updatedAt: expect.any(String),
      schemaVersion: 1,
      location: "Butler Creek Watershed",
      acreageBreakdown: EMPTY_ACREAGE_BREAKDOWN,
    });
  });
});

describe("saveProperty — with several properties", () => {
  it("keeps every other property's index entry when saving one", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "first", "Cedar Creek Ranch");
    await seedProperty(adapter, "second", "Oak Hollow");
    await usePlanStore.getState().openPlan(adapter, "second");

    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "Oak Hollow Farm" });

    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(index.ok && index.value.properties).toEqual([
      { id: "first", name: "Cedar Creek Ranch" },
      { id: "second", name: "Oak Hollow Farm" },
    ]);
  });

  it("writes nothing if the existing index is unreadable", async () => {
    const adapter = new InMemoryAdapter();
    await adapter.writeBinary(GROUNDWORK_INDEX_PATH, new TextEncoder().encode("{ not json"));

    const result = await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(result).toBe(false);
    expect(usePlanStore.getState().saves.property.error?.code).toBe("invalid-json");
    expect(await adapter.exists("properties")).toEqual({ ok: true, value: false });
  });
});

describe("startNewProperty", () => {
  it("leaves the open property alone on disk and puts the store in 'needs-property'", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    await usePlanStore.getState().saveVision(adapter, "<p>first vision</p>");

    usePlanStore.getState().startNewProperty();

    expect(usePlanStore.getState()).toMatchObject({
      status: "needs-property",
      propertyId: null,
      property: null,
      vision: null,
    });
  });

  it("makes the next saveProperty add a second property instead of overwriting the first", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const firstId = usePlanStore.getState().propertyId!;
    await usePlanStore.getState().saveVision(adapter, "<p>first vision</p>");

    usePlanStore.getState().startNewProperty();
    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "Oak Hollow" });

    const state = usePlanStore.getState();
    const secondId = state.propertyId!;
    expect(secondId).not.toBe(firstId);
    expect(state.vision?.html).toBe(""); // the new property's own (empty) vision

    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(index.ok && index.value.properties).toEqual([
      { id: firstId, name: "Cedar Creek Ranch" },
      { id: secondId, name: "Oak Hollow" },
    ]);

    // And the first property is exactly as it was — reopen it to check.
    await usePlanStore.getState().openPlan(adapter, firstId);
    expect(usePlanStore.getState().property?.name).toBe("Cedar Creek Ranch");
    expect(usePlanStore.getState().vision?.html).toBe("<p>first vision</p>");
  });
});

describe("saveVision", () => {
  it("persists the new content and updates the store", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;

    await usePlanStore.getState().saveVision(adapter, "<p>Our land, cared for.</p>");

    const state = usePlanStore.getState();
    expect(state.saves.vision.status).toBe("saved");
    expect(state.vision?.html).toBe("<p>Our land, cared for.</p>");

    const onDisk = await adapter.readJson(visionPath(propertyId), VisionSchema);
    expect(onDisk.ok).toBe(true);
    if (onDisk.ok) expect(onDisk.value.html).toBe("<p>Our land, cared for.</p>");
  });

  it("does nothing destructive when called before a plan is open", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveVision(adapter, "<p>too early</p>");

    const state = usePlanStore.getState();
    expect(state.saves.vision.status).toBe("error");
    expect(state.vision).toBeNull();
  });
});

describe("values worksheet", () => {
  it("defaults to an empty worksheet for a property that hasn't started it", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(usePlanStore.getState().values).toMatchObject({ ratings: {}, others: [] });
  });

  it("saves answers to values.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;

    await usePlanStore.getState().saveValues(adapter, {
      ratings: { "reducing-wildfire-risk": "very-important" },
      others: [{ label: "Raising bees", rating: "undecided" }],
    });
    expect(usePlanStore.getState().saves.values.status).toBe("saved");

    const onDisk = await adapter.readJson(valuesPath(propertyId), ValuesSchema);
    expect(onDisk.ok && onDisk.value.ratings).toEqual({ "reducing-wildfire-risk": "very-important" });

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().values).toMatchObject({
      ratings: { "reducing-wildfire-risk": "very-important" },
      others: [{ label: "Raising bees", rating: "undecided" }],
    });
  });

  it("keeps the previous answers in the store if the write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);
    const adapter = withFailingWrite(real, "values.json");

    await usePlanStore.getState().saveValues(adapter, {
      ratings: { recreation: "not-important" },
      others: [],
    });

    const state = usePlanStore.getState();
    expect(state.saves.values.status).toBe("error");
    expect(state.values?.ratings).toEqual({});
  });

  it("surfaces a corrupt values.json instead of showing a blank worksheet over it", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    await adapter.writeBinary(valuesPath(propertyId), new TextEncoder().encode("{ not json"));

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("error");
    expect(usePlanStore.getState().error?.code).toBe("invalid-json");
  });

  it("does nothing destructive when called before a plan is open", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveValues(adapter, { ratings: {}, others: [] });

    expect(usePlanStore.getState().saves.values.status).toBe("error");
    expect(await adapter.exists("properties")).toEqual({ ok: true, value: false });
  });
});

describe("property description", () => {
  const PARTS = {
    history: "<p>Homesteaded in 1911.</p>",
    terrain: "",
    currentUses: "<p>Our home and a woodlot.</p>",
    landscapeContext: "",
  };

  it("defaults to an empty description for a property that hasn't written one", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    expect(usePlanStore.getState().description).toMatchObject({ history: "", terrain: "" });
  });

  it("saves all four parts to description.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;

    await usePlanStore.getState().saveDescription(adapter, PARTS);
    expect(usePlanStore.getState().saves.description.status).toBe("saved");

    const onDisk = await adapter.readJson(descriptionPath(propertyId), DescriptionSchema);
    expect(onDisk.ok && onDisk.value).toMatchObject(PARTS);

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().description).toMatchObject(PARTS);
  });

  it("keeps the previous description in the store if the write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);
    const adapter = withFailingWrite(real, "description.json");

    await usePlanStore.getState().saveDescription(adapter, PARTS);

    const state = usePlanStore.getState();
    expect(state.saves.description.status).toBe("error");
    expect(state.description?.history).toBe("");
  });

  it("surfaces a corrupt description.json instead of showing a blank description over it", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    await adapter.writeBinary(descriptionPath(propertyId), new TextEncoder().encode("{ not json"));

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("error");
  });

  it("is not carried over when starting a new property", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    await usePlanStore.getState().saveDescription(adapter, PARTS);

    usePlanStore.getState().startNewProperty();
    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "Oak Hollow" });

    expect(usePlanStore.getState().description?.history).toBe("");
  });
});

describe("property maps", () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 4, 5, 6]);

  async function openProperty() {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    return { adapter, propertyId: usePlanStore.getState().propertyId! };
  }

  /** The image files actually present in the property's maps/ folder. */
  async function filesInMaps(adapter: InMemoryAdapter, propertyId: string) {
    const listing = await adapter.listDir(mapImagePath(propertyId, "").replace(/\/$/, ""));
    return listing.ok ? listing.value.map((entry) => entry.name).sort() : [];
  }

  it("starts with no maps", async () => {
    await openProperty();
    expect(usePlanStore.getState().maps?.maps).toEqual([]);
  });

  it("saves several maps, each with its own caption, in order", async () => {
    const { adapter, propertyId } = await openProperty();

    const saved = await usePlanStore.getState().saveMaps(adapter, [
      { id: "aerial", caption: "2025 aerial", image: PNG, page: 1 },
      { id: "soils", caption: "Web Soil Survey overlay", image: JPEG, page: 1 },
    ]);

    expect(saved).toBe(true);
    const onDisk = await adapter.readJson(mapsPath(propertyId), MapsSchema);
    expect(onDisk.ok && onDisk.value.maps.map((m) => [m.id, m.caption])).toEqual([
      ["aerial", "2025 aerial"],
      ["soils", "Web Soil Survey overlay"],
    ]);
    const [aerial, soils] = onDisk.ok ? onDisk.value.maps : [];
    expect(aerial?.image).toMatch(/\.png$/);
    expect(soils?.image).toMatch(/\.jpg$/);
    expect(await adapter.readBinary(mapImagePath(propertyId, aerial!.image))).toEqual({ ok: true, value: PNG });
  });

  it("keeps a map's image when only its caption or position changes", async () => {
    const { adapter, propertyId } = await openProperty();
    await usePlanStore.getState().saveMaps(adapter, [
      { id: "aerial", caption: "", image: PNG, page: 1 },
      { id: "soils", caption: "", image: JPEG, page: 1 },
    ]);
    const before = await filesInMaps(adapter, propertyId);

    await usePlanStore.getState().saveMaps(adapter, [
      { id: "soils", caption: "Soils", image: "keep", page: 1 },
      { id: "aerial", caption: "Aerial", image: "keep", page: 1 },
    ]);

    expect(usePlanStore.getState().maps?.maps.map((m) => [m.id, m.caption])).toEqual([
      ["soils", "Soils"],
      ["aerial", "Aerial"],
    ]);
    expect(await filesInMaps(adapter, propertyId)).toEqual(before);
  });

  it("replaces one map's image, removing only that map's old file", async () => {
    const { adapter, propertyId } = await openProperty();
    await usePlanStore.getState().saveMaps(adapter, [
      { id: "aerial", caption: "", image: PNG, page: 1 },
      { id: "soils", caption: "", image: JPEG, page: 1 },
    ]);
    const soilsImage = usePlanStore.getState().maps!.maps[1]!.image;

    await usePlanStore.getState().saveMaps(adapter, [
      { id: "aerial", caption: "", image: PNG, page: 1 }, // same type, new image
      { id: "soils", caption: "", image: "keep", page: 1 },
    ]);

    const files = await filesInMaps(adapter, propertyId);
    expect(files).toHaveLength(2);
    expect(files).toContain(soilsImage);
    expect(files).toContain(usePlanStore.getState().maps!.maps[0]!.image);
  });

  it("removes a map left out of the list, and its image", async () => {
    const { adapter, propertyId } = await openProperty();
    await usePlanStore.getState().saveMaps(adapter, [
      { id: "aerial", caption: "", image: PNG, page: 1 },
      { id: "soils", caption: "", image: JPEG, page: 1 },
    ]);

    await usePlanStore.getState().saveMaps(adapter, [{ id: "soils", caption: "", image: "keep", page: 1 }]);

    expect(usePlanStore.getState().maps?.maps.map((m) => m.id)).toEqual(["soils"]);
    expect(await filesInMaps(adapter, propertyId)).toHaveLength(1);
  });

  it("refuses a file that isn't PNG, JPEG or PDF, changing nothing", async () => {
    const { adapter, propertyId } = await openProperty();

    const saved = await usePlanStore
      .getState()
      .saveMaps(adapter, [{ id: "gif", caption: "", image: new TextEncoder().encode("GIF89a"), page: 1 }]);

    expect(saved).toBe(false);
    expect(usePlanStore.getState().saves.maps.status).toBe("error");
    expect(await adapter.exists(mapsPath(propertyId))).toEqual({ ok: true, value: false });
  });

  it("stores a PDF map as-is, with the page it shows", async () => {
    const { adapter, propertyId } = await openProperty();
    const PDF = new TextEncoder().encode("%PDF-1.7\n...");

    await usePlanStore.getState().saveMaps(adapter, [{ id: "plat", caption: "County plat", image: PDF, page: 2 }]);

    const entry = usePlanStore.getState().maps!.maps[0]!;
    expect(entry).toMatchObject({ caption: "County plat", page: 2 });
    expect(entry.image).toMatch(/\.pdf$/);
    expect(await adapter.readBinary(mapImagePath(propertyId, entry.image))).toEqual({ ok: true, value: PDF });

    // Choosing a different page keeps the same file.
    await usePlanStore.getState().saveMaps(adapter, [{ id: "plat", caption: "County plat", image: "keep", page: 3 }]);
    expect(usePlanStore.getState().maps!.maps[0]).toMatchObject({ image: entry.image, page: 3 });
  });

  it("always records page 1 for an image map", async () => {
    const { adapter } = await openProperty();

    await usePlanStore.getState().saveMaps(adapter, [{ id: "aerial", caption: "", image: PNG, page: 4 }]);

    expect(usePlanStore.getState().maps!.maps[0]?.page).toBe(1);
  });

  it("leaves the saved maps and their images in place if writing maps.json fails", async () => {
    const { adapter: real, propertyId } = await openProperty();
    await usePlanStore.getState().saveMaps(real, [{ id: "aerial", caption: "", image: PNG, page: 1 }]);
    const original = usePlanStore.getState().maps!.maps[0]!.image;

    const saved = await usePlanStore
      .getState()
      .saveMaps(withFailingWrite(real, "maps.json"), [{ id: "aerial", caption: "", image: JPEG, page: 1 }]);

    expect(saved).toBe(false);
    expect(usePlanStore.getState().maps?.maps[0]?.image).toBe(original);
    // maps.json still points at the original image, so it must still be there.
    expect(await real.exists(mapImagePath(propertyId, original))).toEqual({ ok: true, value: true });
  });
});

describe("management zones", () => {
  const ZONES = [
    { id: "z1", name: "North field", acres: 12, landType: null, description: "Dry pasture." },
    { id: "z2", name: "Home site", acres: 2, landType: null, description: "" },
  ];

  it("saves zones in order to zones.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;

    await usePlanStore.getState().saveZones(adapter, ZONES);

    const onDisk = await adapter.readJson(zonesPath(propertyId), ZonesSchema);
    expect(onDisk.ok && onDisk.value.zones).toEqual(ZONES);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().zones?.zones).toEqual(ZONES);
  });

  it("keeps the previous zones in the store if the write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);

    await usePlanStore.getState().saveZones(withFailingWrite(real, "zones.json"), ZONES);

    expect(usePlanStore.getState().saves.zones.status).toBe("error");
    expect(usePlanStore.getState().zones?.zones).toEqual([]);
  });
});

describe("resource assessments", () => {
  async function openProperty() {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    return { adapter, propertyId: usePlanStore.getState().propertyId! };
  }

  it("starts with no guidelines chosen and an empty assessment for each", async () => {
    await openProperty();
    const state = usePlanStore.getState();
    expect(state.property?.assessments).toEqual([]);
    expect(state.assessments?.wildlife).toMatchObject({ guideline: "wildlife", answers: {} });
    expect(Object.keys(state.assessments!)).toHaveLength(8);
  });

  it("saves the chosen guidelines to property.json, and saving the property keeps them", async () => {
    const { adapter, propertyId } = await openProperty();

    expect(await usePlanStore.getState().chooseAssessments(adapter, ["wildlife"])).toBe(true);
    await usePlanStore.getState().saveProperty(adapter, { ...PROPERTY_FORM, name: "Renamed" });

    const onDisk = await adapter.readJson(propertyPath(propertyId), PropertySchema);
    expect(onDisk.ok && onDisk.value).toMatchObject({ name: "Renamed", assessments: ["wildlife"] });
  });

  it("saves each step's part without disturbing the others", async () => {
    const { adapter, propertyId } = await openProperty();
    const answers = { "habitat-oak": { value: "yes" as const, note: "North slope" } };

    await usePlanStore.getState().saveAssessment(adapter, "wildlife", { answers });
    await usePlanStore.getState().saveAssessment(adapter, "wildlife", {
      review: { healthy: [], concerns: [{ id: "1", text: "Scotch broom" }], overallCondition: "fair", investigate: [], systems: {} },
    });
    await usePlanStore.getState().saveAssessment(adapter, "wildlife", {
      assessedOn: { year: 2026, season: "fall" },
      summary: { goals: [], findings: "<p>Fair.</p>", followUps: [{ id: "2", text: "Pull broom" }], extra: {} },
    });

    const onDisk = await adapter.readJson(assessmentPath(propertyId, "wildlife"), AssessmentSchema);
    expect(onDisk.ok && onDisk.value).toMatchObject({
      answers,
      review: { overallCondition: "fair" },
      summary: { findings: "<p>Fair.</p>" },
      assessedOn: { year: 2026, season: "fall" },
    });
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().assessments?.wildlife.answers).toEqual(answers);
  });

  it("loads an assessment saved before fill-in tables, written answers, healthy conditions and extra boxes existed", async () => {
    const { adapter, propertyId } = await openProperty();
    const older = {
      schemaVersion: 1,
      guideline: "wildlife",
      assessedOn: null,
      answers: { "habitat-oak": { value: "yes", note: "" } },
      review: { concerns: [], overallCondition: "fair", investigate: [], systems: {} },
      summary: { goals: [], findings: "", followUps: [] },
      updatedAt: "2026-10-01T00:00:00.000Z",
    };
    await adapter.writeBinary(assessmentPath(propertyId, "wildlife"), new TextEncoder().encode(JSON.stringify(older)));

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("ready");
    expect(usePlanStore.getState().assessments?.wildlife).toMatchObject({
      answers: older.answers,
      records: {},
      responses: {},
      review: { healthy: [], overallCondition: "fair" },
      summary: { extra: {} },
    });
  });

  it("saves a fill-in table and an extra summary box", async () => {
    const { adapter, propertyId } = await openProperty();
    const soils = [{ id: "1", values: { name: "Ruch", texture: "silty loam" } }];

    await usePlanStore.getState().saveAssessment(adapter, "soils", { records: { "soil-type": soils } });
    await usePlanStore.getState().saveAssessment(adapter, "soils", {
      summary: { goals: [], findings: "", followUps: [], extra: { "soil-map-units": "<p>Ruch: orchards.</p>" } },
    });

    const onDisk = await adapter.readJson(assessmentPath(propertyId, "soils"), AssessmentSchema);
    expect(onDisk.ok && onDisk.value).toMatchObject({
      records: { "soil-type": soils },
      summary: { extra: { "soil-map-units": "<p>Ruch: orchards.</p>" } },
    });
  });

  it("saves written answers alongside the worksheet's checklist answers", async () => {
    const { adapter, propertyId } = await openProperty();
    const responses = { "time-energy-now": "Weekends", "business-plan": "Not yet" };

    await usePlanStore.getState().saveAssessment(adapter, "economics", {
      answers: { "own-boss": { value: "yes", note: "" } },
      responses,
    });

    const onDisk = await adapter.readJson(assessmentPath(propertyId, "economics"), AssessmentSchema);
    expect(onDisk.ok && onDisk.value).toMatchObject({ answers: { "own-boss": { value: "yes" } }, responses });
  });

  it("keeps what was saved if a step's write fails", async () => {
    const { adapter: real } = await openProperty();

    const ok = await usePlanStore
      .getState()
      .saveAssessment(withFailingWrite(real, "assessments/wildlife.json"), "wildlife", {
        answers: { "habitat-oak": { value: "yes", note: "" } },
      });

    expect(ok).toBe(false);
    expect(usePlanStore.getState().saves.assessment.status).toBe("error");
    expect(usePlanStore.getState().assessments?.wildlife.answers).toEqual({});
  });

  it("surfaces a corrupt assessment file instead of showing a blank one over it", async () => {
    const { adapter, propertyId } = await openProperty();
    await adapter.writeBinary(assessmentPath(propertyId, "wildlife"), new TextEncoder().encode("{ nope"));

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("error");
  });
});

describe("photo points and photos", () => {
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 4, 5, 6]);
  const GATE = { ...newPhotoPoint("North gate"), id: "north-gate" };

  async function openProperty() {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    return { adapter, propertyId: usePlanStore.getState().propertyId! };
  }

  function photo(overrides: Partial<NewPhoto> = {}): NewPhoto {
    return { bytes: JPEG, takenOn: { year: 2026, month: 10, day: 14 }, caption: "", places: [], ...overrides };
  }

  async function filesInPhotos(adapter: StorageAdapter, propertyId: string) {
    const listing = await adapter.listDir(photosDir(propertyId));
    return listing.ok ? listing.value.map((entry) => entry.name).sort() : [];
  }

  it("starts with no photo points and no photos", async () => {
    await openProperty();
    expect(usePlanStore.getState().photoPoints?.points).toEqual([]);
    expect(usePlanStore.getState().photos).toEqual({ photos: [], unreadable: [] });
  });

  it("saves photo points in order and reloads them", async () => {
    const { adapter, propertyId } = await openProperty();
    const points = [GATE, { ...newPhotoPoint("Creek crossing"), id: "creek" }];

    expect(await usePlanStore.getState().savePhotoPoints(adapter, points)).toBe(true);

    const onDisk = await adapter.readJson(photoPointsPath(propertyId), PhotoPointsSchema);
    expect(onDisk.ok && onDisk.value.points).toEqual(points);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().photoPoints?.points).toEqual(points);
  });

  it("adds a photo as its file, untouched, beside a same-name sidecar", async () => {
    const { adapter, propertyId } = await openProperty();
    await usePlanStore.getState().savePhotoPoints(adapter, [GATE]);

    const [added] = await usePlanStore
      .getState()
      .addPhotos(adapter, [photo({ takenOn: { year: 1952 }, caption: "The old barn", places: [place.point("north-gate")] })]);

    expect(added?.file).toMatch(/^1952 North gate [0-9a-f]{4}\.jpg$/);
    const stem = added!.file.replace(/\.jpg$/, "");
    expect(await filesInPhotos(adapter, propertyId)).toEqual([`${stem}.jpg`, `${stem}.json`]);
    expect(await adapter.readBinary(photoPath(propertyId, added!.file))).toEqual({ ok: true, value: JPEG });
    const sidecar = await adapter.readJson(photoPath(propertyId, `${stem}.json`), PhotoSchema);
    expect(sidecar.ok && sidecar.value).toMatchObject({
      takenOn: { year: 1952 },
      caption: "The old barn",
      places: ["point:north-gate"],
    });
    expect(usePlanStore.getState().saves.photos.status).toBe("saved");
  });

  it("names a photo from its caption when it isn't at a photo point", async () => {
    const { adapter } = await openProperty();
    const [added] = await usePlanStore.getState().addPhotos(adapter, [photo({ caption: "Forest edge", takenOn: null })]);
    expect(added?.file).toMatch(/^Forest edge [0-9a-f]{4}\.jpg$/);
  });

  it("names a photo from the name it came with when there's nothing else", async () => {
    const { adapter } = await openProperty();
    const [added] = await usePlanStore
      .getState()
      .addPhotos(adapter, [photo({ takenOn: { year: 1952 }, originalName: "barn scan.final.jpeg" })]);
    expect(added?.file).toMatch(/^1952 barn scan final [0-9a-f]{4}\.jpg$/);
  });

  it("adds several photos at once, each under its own name, and reloads them", async () => {
    const { adapter } = await openProperty();

    const added = await usePlanStore.getState().addPhotos(adapter, [photo(), photo({ bytes: PNG }), photo()]);

    expect(added).toHaveLength(3);
    expect(new Set(added.map((p) => p.file)).size).toBe(3);
    expect(added[1]?.file).toMatch(/\.png$/);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().photos?.photos.map((p) => p.id).sort()).toEqual(added.map((p) => p.id).sort());
  });

  it("refuses the whole batch if any file isn't JPEG, PNG or HEIC", async () => {
    const { adapter, propertyId } = await openProperty();

    const added = await usePlanStore
      .getState()
      .addPhotos(adapter, [photo(), photo({ bytes: new TextEncoder().encode("GIF89a") })]);

    expect(added).toEqual([]);
    expect(usePlanStore.getState().saves.photos.status).toBe("error");
    expect(await filesInPhotos(adapter, propertyId)).toEqual([]);
  });

  it("removes the file again if its sidecar can't be written, keeping photos added before it", async () => {
    const { adapter: real, propertyId } = await openProperty();
    let writes = 0;
    const adapter: StorageAdapter = {
      readJson: (...args) => real.readJson(...args),
      readBinary: (...args) => real.readBinary(...args),
      writeBinary: (...args) => real.writeBinary(...args),
      remove: (...args) => real.remove(...args),
      exists: (...args) => real.exists(...args),
      listDir: (...args) => real.listDir(...args),
      ensureDir: (...args) => real.ensureDir(...args),
      writeJson: async (path, schema, data) =>
        ++writes === 2 ? { ok: false, error: { code: "io-error", message: "simulated" } } : real.writeJson(path, schema, data),
    };

    const added = await usePlanStore.getState().addPhotos(adapter, [photo(), photo(), photo()]);

    expect(added).toHaveLength(1);
    expect(usePlanStore.getState().photos?.photos).toEqual(added);
    expect(usePlanStore.getState().saves.photos.status).toBe("error");
    const stem = added[0]!.file.replace(/\.jpg$/, "");
    expect(await filesInPhotos(real, propertyId)).toEqual([`${stem}.jpg`, `${stem}.json`]);
  });

  it("edits one photo's sidecar without renaming its file", async () => {
    const { adapter, propertyId } = await openProperty();
    const [first, second] = await usePlanStore.getState().addPhotos(adapter, [photo(), photo()]);

    const saved = await usePlanStore.getState().updatePhoto(adapter, first!.id, {
      caption: "Looking north",
      takenOn: { year: 1978, season: "summer" },
      places: [place.description, place.description, place.assessment("forests")],
    });

    expect(saved).toBe(true);
    const sidecar = await adapter.readJson(photoPath(propertyId, first!.file.replace(/\.jpg$/, ".json")), PhotoSchema);
    expect(sidecar.ok && sidecar.value).toMatchObject({
      file: first!.file,
      caption: "Looking north",
      takenOn: { year: 1978, season: "summer" },
      places: ["description", "assessment:forests"],
    });
    expect(usePlanStore.getState().photos?.photos.find((p) => p.id === second!.id)).toEqual(second);
  });

  it("keeps a photo as it was in the store if its sidecar can't be written", async () => {
    const { adapter: real } = await openProperty();
    const [added] = await usePlanStore.getState().addPhotos(real, [photo({ caption: "Before" })]);

    const saved = await usePlanStore
      .getState()
      .updatePhoto(withFailingWrite(real, "photos/"), added!.id, { caption: "After" });

    expect(saved).toBe(false);
    expect(usePlanStore.getState().photos?.photos[0]?.caption).toBe("Before");
  });

  it("deletes a photo's sidecar and file together", async () => {
    const { adapter, propertyId } = await openProperty();
    const [gone, kept] = await usePlanStore.getState().addPhotos(adapter, [photo(), photo()]);

    expect(await usePlanStore.getState().deletePhoto(adapter, gone!.id)).toBe(true);

    expect(usePlanStore.getState().photos?.photos.map((p) => p.id)).toEqual([kept!.id]);
    const stem = kept!.file.replace(/\.jpg$/, "");
    expect(await filesInPhotos(adapter, propertyId)).toEqual([`${stem}.jpg`, `${stem}.json`]);
  });

  it("takes a deleted photo point out of its photos' places, keeping the photos", async () => {
    const { adapter, propertyId } = await openProperty();
    const creek = { ...newPhotoPoint("Creek"), id: "creek" };
    await usePlanStore.getState().savePhotoPoints(adapter, [GATE, creek]);
    const [atGate, atCreek] = await usePlanStore.getState().addPhotos(adapter, [
      photo({ places: [place.point("north-gate"), place.description] }),
      photo({ places: [place.point("creek")] }),
    ]);

    await usePlanStore.getState().savePhotoPoints(adapter, [creek]);

    const photos = usePlanStore.getState().photos!.photos;
    expect(photos.find((p) => p.id === atGate!.id)?.places).toEqual(["description"]);
    expect(photos.find((p) => p.id === atCreek!.id)?.places).toEqual(["point:creek"]);
    const sidecar = await adapter.readJson(photoPath(propertyId, atGate!.file.replace(/\.jpg$/, ".json")), PhotoSchema);
    expect(sidecar.ok && sidecar.value.places).toEqual(["description"]);
  });

  it("takes a deleted zone out of its photos' places", async () => {
    const { adapter } = await openProperty();
    const zone = { id: "z1", name: "North field", acres: null, landType: null, description: "" };
    await usePlanStore.getState().saveZones(adapter, [zone]);
    const [added] = await usePlanStore.getState().addPhotos(adapter, [photo({ places: [place.zone("z1")] })]);

    await usePlanStore.getState().saveZones(adapter, []);

    expect(usePlanStore.getState().photos?.photos.find((p) => p.id === added!.id)?.places).toEqual([]);
  });

  it("loads every other photo when one sidecar is unreadable", async () => {
    const { adapter, propertyId } = await openProperty();
    const [good] = await usePlanStore.getState().addPhotos(adapter, [photo()]);
    await adapter.writeBinary(photoPath(propertyId, "broken 0000.json"), new TextEncoder().encode("{ not json"));
    // A sidecar copied by hand under another name still describes the first photo.
    await adapter.writeJson(photoPath(propertyId, "copy 0000.json"), PhotoSchema, { ...good!, id: "other" });

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("ready");
    const library = usePlanStore.getState().photos!;
    expect(library.photos.map((p) => p.id)).toEqual([good!.id]);
    expect(library.unreadable.map((u) => u.sidecar)).toEqual(["broken 0000.json", "copy 0000.json"]);
  });

  it("skips a photo file that has no sidecar", async () => {
    const { adapter, propertyId } = await openProperty();
    await adapter.writeBinary(photoPath(propertyId, "stray.jpg"), JPEG);

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().photos).toEqual({ photos: [], unreadable: [] });
  });
});

describe("goals and actions", () => {
  const GOALS = [
    { id: "g1", text: "Reduce fuels in the oak woodland", from: ["assessment:wildfire:wf-g1"] },
    { id: "g2", text: "Have fun!", from: [] },
  ];

  it("saves goals and the reality check to goals.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    expect(usePlanStore.getState().goals?.goals).toEqual([]);

    const ok = await usePlanStore.getState().saveGoals(adapter, { goals: GOALS, realityCheck: "<p>Weekends only.</p>" });

    expect(ok).toBe(true);
    const onDisk = await adapter.readJson(goalsPath(propertyId), GoalsSchema);
    expect(onDisk.ok && onDisk.value.goals).toEqual(GOALS);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().goals).toMatchObject({ goals: GOALS, realityCheck: "<p>Weekends only.</p>" });
  });

  it("saves actions in priority order to actions.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    const first = newAction("Thin the oak woodland", {
      goalIds: ["g1"],
      zoneIds: ["z1"],
      sources: [{ assessment: "wildfire", followUpId: "wf-f1" }, { assessment: "forests", followUpId: "f-f2" }],
      startDate: { year: 2026, season: "fall" },
      budget: 750,
      steps: [{ id: "s1", text: "Mark the trees to keep", done: true }],
    });
    const second = newAction("Build a new trail", { status: "done" });

    await usePlanStore.getState().saveActions(adapter, [first, second]);

    const onDisk = await adapter.readJson(actionsPath(propertyId), ActionsSchema);
    expect(onDisk.ok && onDisk.value.actions).toEqual([first, second]);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().actions?.actions).toEqual([first, second]);
  });

  it("keeps what was saved before if a write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);

    const goalsOk = await usePlanStore.getState().saveGoals(withFailingWrite(real, "goals.json"), { goals: GOALS, realityCheck: "" });
    const actionsOk = await usePlanStore.getState().saveActions(withFailingWrite(real, "actions.json"), [newAction("Thin")]);

    expect([goalsOk, actionsOk]).toEqual([false, false]);
    expect(usePlanStore.getState()).toMatchObject({ saves: { goals: { status: "error" }, actions: { status: "error" } } });
    expect(usePlanStore.getState().goals?.goals).toEqual([]);
    expect(usePlanStore.getState().actions?.actions).toEqual([]);
  });

  it("refuses to open a plan whose actions.json is unreadable", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    await adapter.writeBinary(actionsPath(propertyId), new TextEncoder().encode("{ not json"));

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().status).toBe("error");
  });
});

describe("annual reviews", () => {
  it("saves reviews newest year first to reviews.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    expect(usePlanStore.getState().reviews?.reviews).toEqual([]);
    const older = newReview(2025, { checked: ["vision"], focusActionIds: ["a1"] });
    const newer = newReview(2026, { lookingBack: "<p>A wet year.</p>", fullUpdate: true });

    const ok = await usePlanStore.getState().saveReviews(adapter, [older, newer]);

    expect(ok).toBe(true);
    const onDisk = await adapter.readJson(reviewsPath(propertyId), ReviewsSchema);
    expect(onDisk.ok && onDisk.value.reviews).toEqual([newer, older]);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().reviews?.reviews).toEqual([newer, older]);
  });

  it("refuses two reviews of the same year, keeping what was saved", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    const ok = await usePlanStore.getState().saveReviews(adapter, [newReview(2026), newReview(2026)]);

    expect(ok).toBe(false);
    expect(usePlanStore.getState().saves.reviews.status).toBe("error");
    expect(usePlanStore.getState().reviews?.reviews).toEqual([]);
  });

  it("keeps what was saved before if a write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);

    const ok = await usePlanStore.getState().saveReviews(withFailingWrite(real, "reviews.json"), [newReview(2026)]);

    expect(ok).toBe(false);
    expect(usePlanStore.getState().reviews?.reviews).toEqual([]);
  });
});

describe("field notes", () => {
  it("saves notes newest first, undated last, to notes.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    expect(usePlanStore.getState().notes?.notes).toEqual([]);
    const older = newNote({ date: { year: 2025, season: "spring" }, text: "Frost on the 3rd", places: ["zone:z1"] });
    const undated = newNote({ text: "Elk crossed the lower field" });
    const newer = newNote({ date: { year: 2026, month: 5, day: 2 }, text: "Bluebirds", places: ["assessment:wildlife"] });

    const ok = await usePlanStore.getState().saveNotes(adapter, [older, undated, newer]);

    expect(ok).toBe(true);
    const onDisk = await adapter.readJson(notesPath(propertyId), NotesSchema);
    expect(onDisk.ok && onDisk.value.notes).toEqual([newer, older, undated]);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().notes?.notes).toEqual([newer, older, undated]);
  });

  it("keeps what was saved before if a write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);

    const ok = await usePlanStore.getState().saveNotes(withFailingWrite(real, "notes.json"), [newNote({ text: "Deer" })]);

    expect(ok).toBe(false);
    expect(usePlanStore.getState().saves.notes.status).toBe("error");
    expect(usePlanStore.getState().notes?.notes).toEqual([]);
  });
});

describe("contacts", () => {
  it("saves contacts sorted by name to contacts.json and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    const zoe = newContact("Zoë Field", { kind: "neighbor" });
    const dale = newContact("dale Example", { organization: "Jackson SWCD", kind: "agency" });

    const ok = await usePlanStore.getState().saveContacts(adapter, [zoe, dale]);

    expect(ok).toBe(true);
    const onDisk = await adapter.readJson(contactsPath(propertyId), ContactsSchema);
    expect(onDisk.ok && onDisk.value.contacts).toEqual([dale, zoe]);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().contacts?.contacts).toEqual([dale, zoe]);
  });

  it("keeps what was saved before if a write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);

    const ok = await usePlanStore.getState().saveContacts(withFailingWrite(real, "contacts.json"), [newContact("Dale")]);

    expect(ok).toBe(false);
    expect(usePlanStore.getState().saves.contacts.status).toBe("error");
    expect(usePlanStore.getState().contacts?.contacts).toEqual([]);
  });
});

describe("references", () => {
  it("saves your references and changes to program links, and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    const values = {
      references: [newReference("Xerces pollinator lists", { section: "assessment:wildlife", url: "https://xerces.org/" })],
      programLinks: [{ of: "https://old.example.org/a", url: "https://new.example.org/a", title: null, retired: false, updatedAt: "2026-11-06T00:00:00.000Z" }],
    };

    expect(await usePlanStore.getState().saveReferences(adapter, values)).toBe(true);

    const onDisk = await adapter.readJson(referencesPath(propertyId), ReferencesSchema);
    expect(onDisk.ok && onDisk.value).toMatchObject(values);
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().references).toMatchObject(values);
  });

  it("keeps what was saved before if a write fails", async () => {
    const real = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(real, PROPERTY_FORM);
    const ok = await usePlanStore
      .getState()
      .saveReferences(withFailingWrite(real, "references.json"), { references: [newReference("A book")], programLinks: [] });
    expect(ok).toBe(false);
    expect(usePlanStore.getState().references?.references).toEqual([]);
  });
});

describe("attachments", () => {
  const PDF = new TextEncoder().encode("%PDF-1.4 a pretend lab report");

  it("copies files into attachments/ with sidecars, and reloads them", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;

    const added = await usePlanStore
      .getState()
      .addAttachments(adapter, [{ bytes: PDF, name: "Lab_Results 0912.pdf", places: ["action:a1"], text: "nitrate 2.1 mg/L" }]);

    expect(added).toHaveLength(1);
    const attachment = added[0]!;
    expect(attachment).toMatchObject({ title: "Lab Results 0912", category: "other", type: "application/pdf", size: PDF.length, text: "nitrate 2.1 mg/L" });
    expect(attachment.file).toMatch(/^\d{4}-\d{2}-\d{2} Lab Results 0912 [a-f0-9]{4}\.pdf$/);
    const bytes = await adapter.readBinary(`properties/${propertyId}/attachments/${attachment.file}`);
    expect(bytes.ok && bytes.value).toEqual(PDF);
    const sidecar = await adapter.readJson(`properties/${propertyId}/attachments/${attachment.file.replace(/\.pdf$/, ".json")}`, AttachmentSchema);
    expect(sidecar.ok && sidecar.value).toEqual(attachment);

    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().attachments?.attachments).toEqual([attachment]);
  });

  it("updates details and deletes the file with its sidecar", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const propertyId = usePlanStore.getState().propertyId!;
    const [attachment] = await usePlanStore.getState().addAttachments(adapter, [{ bytes: PDF, name: "deed.pdf", places: [], text: "" }]);

    expect(await usePlanStore.getState().updateAttachment(adapter, attachment!.id, { title: "Deed", category: "legal" })).toBe(true);
    expect(usePlanStore.getState().attachments?.attachments[0]).toMatchObject({ title: "Deed", category: "legal", file: attachment!.file });

    expect(await usePlanStore.getState().deleteAttachment(adapter, attachment!.id)).toBe(true);
    const listing = await adapter.listDir(`properties/${propertyId}/attachments`);
    expect(listing.ok && listing.value).toEqual([]);
  });

  it("refuses a kind of file it doesn't keep", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    const added = await usePlanStore.getState().addAttachments(adapter, [{ bytes: PDF, name: "setup.exe", places: [], text: "" }]);
    expect(added).toEqual([]);
    expect(usePlanStore.getState().saves.attachments.status).toBe("error");
  });
});

describe("forgetting what a delete removed (A-12)", () => {
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 7, 8, 9]);
  const PDF = new TextEncoder().encode("%PDF-1.4 a pretend survey");
  const ZONE = { id: "z1", name: "North field", acres: null, landType: null, description: "" };
  const OTHER_ZONE = { ...ZONE, id: "z2", name: "Creek" };

  async function openProperty() {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);
    return { adapter, propertyId: usePlanStore.getState().propertyId! };
  }

  async function reloaded(adapter: StorageAdapter) {
    usePlanStore.getState().reset();
    await usePlanStore.getState().openPlan(adapter);
    return usePlanStore.getState();
  }

  it("takes a deleted zone off actions, photo points, field notes and attachments, on disk too", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().saveZones(adapter, [ZONE, OTHER_ZONE]);
    await store().saveActions(adapter, [newAction("Fence", { id: "a1", zoneIds: ["z1", "z2"] })]);
    await store().savePhotoPoints(adapter, [{ ...newPhotoPoint("Gate"), id: "gate", zoneIds: ["z1"] }]);
    await store().saveNotes(adapter, [newNote({ id: "n1", text: "Thistle", places: [place.zone("z1"), place.description] })]);
    await store().addAttachments(adapter, [{ bytes: PDF, name: "survey.pdf", places: [place.zone("z1")], text: "" }]);

    expect(await store().saveZones(adapter, [OTHER_ZONE])).toBe(true);

    const after = await reloaded(adapter);
    expect(after.actions?.actions[0]?.zoneIds).toEqual(["z2"]);
    expect(after.photoPoints?.points[0]?.zoneIds).toEqual([]);
    expect(after.notes?.notes[0]?.places).toEqual(["description"]);
    expect(after.attachments?.attachments[0]?.places).toEqual([]);
  });

  it("takes a deleted photo point off the actions that monitor from it", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().savePhotoPoints(adapter, [{ ...newPhotoPoint("Gate"), id: "gate" }]);
    const action = newAction("Fence", { id: "a1" });
    await store().saveActions(adapter, [{ ...action, monitoring: { ...action.monitoring, pointIds: ["gate"] } }]);

    await store().savePhotoPoints(adapter, []);

    expect((await reloaded(adapter)).actions?.actions[0]?.monitoring.pointIds).toEqual([]);
  });

  it("takes a deleted goal off its actions", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    const goals = [
      { id: "g1", text: "Healthy oaks", from: [] },
      { id: "g2", text: "Less brush", from: [] },
    ];
    await store().saveGoals(adapter, { goals, realityCheck: "" });
    await store().saveActions(adapter, [newAction("Thin firs", { id: "a1", goalIds: ["g1", "g2"] })]);

    await store().saveGoals(adapter, { goals: [goals[1]!], realityCheck: "" });

    expect((await reloaded(adapter)).actions?.actions[0]?.goalIds).toEqual(["g2"]);
  });

  it("takes a deleted action off its photos, attachments and annual reviews", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().saveActions(adapter, [newAction("Fence", { id: "a1" }), newAction("Pump roof", { id: "a2" })]);
    await store().addPhotos(adapter, [{ bytes: JPEG, takenOn: null, caption: "", places: [place.action("a1"), place.description] }]);
    await store().addAttachments(adapter, [{ bytes: PDF, name: "quote.pdf", places: [place.action("a1")], text: "" }]);
    await store().saveReviews(adapter, [newReview(2026, { focusActionIds: ["a1", "a2"] })]);

    await store().saveActions(adapter, store().actions!.actions.filter((a) => a.id !== "a1"));

    const after = await reloaded(adapter);
    expect(after.photos?.photos[0]?.places).toEqual(["description"]);
    expect(after.attachments?.attachments[0]?.places).toEqual([]);
    expect(after.reviews?.reviews[0]?.focusActionIds).toEqual(["a2"]);
  });

  it("takes a deleted field note off its photos", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().saveNotes(adapter, [newNote({ id: "n1", text: "Deer sign" })]);
    await store().addPhotos(adapter, [{ bytes: JPEG, takenOn: null, caption: "", places: [place.note("n1")] }]);

    await store().saveNotes(adapter, []);

    expect((await reloaded(adapter)).photos?.photos[0]?.places).toEqual([]);
  });

  it("takes a deleted contact off actions, keeping the words in Who will do it", async () => {
    const { adapter } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().saveContacts(adapter, [newContact("Dale", { id: "c1" })]);
    await store().saveActions(adapter, [newAction("Fence", { id: "a1", who: "Me, with Dale", contactIds: ["c1"] })]);

    await store().saveContacts(adapter, []);

    const action = (await reloaded(adapter)).actions?.actions[0];
    expect(action?.contactIds).toEqual([]);
    expect(action?.who).toBe("Me, with Dale");
  });

  it("rewrites nothing else when a save removes nothing", async () => {
    const { adapter, propertyId } = await openProperty();
    const store = () => usePlanStore.getState();
    await store().saveZones(adapter, [ZONE]);
    await store().saveActions(adapter, [newAction("Fence", { id: "a1", zoneIds: ["z1"] })]);
    const before = await adapter.readJson(actionsPath(propertyId), ActionsSchema);

    await store().saveZones(adapter, [{ ...ZONE, name: "North pasture" }]);

    expect(await adapter.readJson(actionsPath(propertyId), ActionsSchema)).toEqual(before);
  });
});

describe("plans opened by another version of Groundwork (A-04)", () => {
  it("notes this version in a plan last opened by an older one", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "p1", "Cedar Creek Ranch");

    await usePlanStore.getState().openPlan(adapter);

    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(index.ok && index.value.appVersion).toBe("1.0.0");
    expect(usePlanStore.getState()).toMatchObject({ status: "ready", newerVersion: null });
  });

  it("opens a plan last opened by a newer version read-only, and leaves its note alone", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "p1", "Cedar Creek Ranch");
    const index = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    if (!index.ok) throw new Error("no index");
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, { ...index.value, appVersion: "9.0.0" });

    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState()).toMatchObject({ status: "ready", newerVersion: "9.0.0" });
    const after = await adapter.readJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema);
    expect(after.ok && after.value.appVersion).toBe("9.0.0");
  });
});

describe("switching plans while loading or saving (A-05)", () => {
  it("drops a save that finishes after the plan was closed", async () => {
    const adapter = new InMemoryAdapter();
    await seedProperty(adapter, "p1", "Cedar Creek Ranch");
    await usePlanStore.getState().openPlan(adapter);

    const saving = usePlanStore.getState().saveGoals(adapter, { goals: [], realityCheck: "" });
    usePlanStore.getState().reset();

    expect(await saving).toBe(false);
    expect(usePlanStore.getState()).toMatchObject({ status: "idle", goals: null });
    expect(usePlanStore.getState().saves.goals.status).toBe("idle");
  });

  it("shows the plan opened last, even if an earlier one finishes loading later", async () => {
    const first = new InMemoryAdapter();
    await seedProperty(first, "p1", "Cedar Creek Ranch");
    const second = new InMemoryAdapter();
    await seedProperty(second, "p2", "Oak Hollow");

    const openingFirst = usePlanStore.getState().openPlan(first);
    const openingSecond = usePlanStore.getState().openPlan(second);
    await Promise.all([openingFirst, openingSecond]);

    expect(usePlanStore.getState().property?.name).toBe("Oak Hollow");
  });
});

describe("reset", () => {
  it("returns the store to its initial state", async () => {
    const adapter = new InMemoryAdapter();
    await usePlanStore.getState().saveProperty(adapter, PROPERTY_FORM);

    usePlanStore.getState().reset();

    expect(usePlanStore.getState()).toMatchObject({
      status: "idle",
      propertyId: null,
      property: null,
      vision: null,
    });
  });
});

describe("migrations (docs/migrations.md)", () => {
  const OLD_GOALS = {
    schemaVersion: 1,
    goals: [{ id: "g1", text: "Have fun!", categories: ["quality-of-life"], from: [] }],
    realityCheck: "",
    updatedAt: "2026-11-05T12:00:00.000Z",
  };

  async function oldPlan(appVersion?: string): Promise<InMemoryAdapter> {
    const adapter = new InMemoryAdapter();
    await adapter.writeJson(GROUNDWORK_INDEX_PATH, GroundworkIndexSchema, {
      schemaVersion: 1,
      ...(appVersion ? { appVersion } : {}),
      properties: [{ id: "p1", name: "Cedar Creek Ranch" }],
    });
    await adapter.writeJson(propertyPath("p1"), PropertySchema, {
      schemaVersion: 1,
      id: "p1",
      ...PROPERTY_FORM,
      assessments: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    await adapter.writeBinary(goalsPath("p1"), new TextEncoder().encode(JSON.stringify(OLD_GOALS)));
    return adapter;
  }

  async function goalsOnDisk(adapter: InMemoryAdapter): Promise<string> {
    const read = await adapter.readBinary(goalsPath("p1"));
    return read.ok ? new TextDecoder().decode(read.value) : "";
  }

  it("opens a plan in an older shape with its migrations pending, and doesn't touch the file", async () => {
    const adapter = await oldPlan();
    await usePlanStore.getState().openPlan(adapter);

    const state = usePlanStore.getState();
    expect(state.status).toBe("ready");
    expect(state.pendingMigrations).toHaveLength(1);
    expect(state.pendingMigrations[0]).toMatchObject({ migrationId: "2026-12-goal-categories", path: goalsPath("p1") });
    expect(state.pendingMigrations[0]!.change.items).toEqual(["“Have fun!” (quality of life)"]);
    expect(state.goals?.goals.map((goal) => goal.text)).toEqual(["Have fun!"]);
    expect(await goalsOnDisk(adapter)).toContain('"categories"');
  });

  it("rewrites the file on applyMigrations and opens again with none pending", async () => {
    const adapter = await oldPlan();
    await usePlanStore.getState().openPlan(adapter);

    // A save tried while the plan was read-only failed; its error shouldn't outlive the update.
    usePlanStore.setState({ saves: { ...usePlanStore.getState().saves, goals: { status: "error", error: { code: "io-error", message: "refused" } } } });
    expect(await usePlanStore.getState().applyMigrations(adapter)).toEqual({ ok: true });

    expect(usePlanStore.getState().saves.goals.status).toBe("idle");
    expect(usePlanStore.getState().pendingMigrations).toEqual([]);
    expect(usePlanStore.getState().status).toBe("ready");
    const onDisk = await adapter.readJson(goalsPath("p1"), GoalsSchema);
    expect(onDisk.ok && onDisk.value.goals).toEqual([{ id: "g1", text: "Have fun!", from: [] }]);
    expect(await goalsOnDisk(adapter)).not.toContain('"categories"');
  });

  it("keeps the migrations pending and returns the error when a write fails", async () => {
    const adapter = await oldPlan();
    await usePlanStore.getState().openPlan(adapter);

    const result = await usePlanStore.getState().applyMigrations(withFailingWrite(adapter, "goals.json"));

    expect(result.ok).toBe(false);
    expect(usePlanStore.getState().pendingMigrations).toHaveLength(1);
    expect(await goalsOnDisk(adapter)).toContain('"categories"');
  });

  it("never migrates a plan a newer Groundwork opened", async () => {
    const adapter = await oldPlan("99.0.0");
    await usePlanStore.getState().openPlan(adapter);

    expect(usePlanStore.getState().newerVersion).toBe("99.0.0");
    expect(usePlanStore.getState().pendingMigrations).toEqual([]);
  });

  it("runs every migration a file needs before writing it once, so none loses what a later one reads", async () => {
    const adapter = await oldPlan();
    const action = { ...newAction("Roof", { id: "a1", status: "done" }), priority: false };
    const old = { ...action, completion: { ...action.completion, startDate: { year: 2026, month: 4 } } };
    const file = { schemaVersion: 1, actions: [old], updatedAt: "2026-11-05T12:00:00.000Z" };
    await adapter.writeBinary(actionsPath("p1"), new TextEncoder().encode(JSON.stringify(file)));
    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().pendingMigrations.map((item) => item.migrationId)).toEqual([
      "2026-12-goal-categories",
      "2026-12-action-priority",
      "2026-12-actual-start",
    ]);

    expect(await usePlanStore.getState().applyMigrations(adapter)).toEqual({ ok: true });

    expect(usePlanStore.getState().pendingMigrations).toEqual([]);
    expect(usePlanStore.getState().actions?.actions[0]?.startDate).toEqual({ year: 2026, month: 4 });
  });

  it("finds nothing pending in a plan already in the current shape", async () => {
    const adapter = await oldPlan();
    await usePlanStore.getState().openPlan(adapter);
    await usePlanStore.getState().applyMigrations(adapter);

    await usePlanStore.getState().openPlan(adapter);
    expect(usePlanStore.getState().pendingMigrations).toEqual([]);
  });
});
