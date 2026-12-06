/**
 * Where each piece of plan data lives, relative to the plan folder — the
 * one place that knows the layout documented in CLAUDE.md's "Data model",
 * so it isn't hand-typed (and easy to get subtly wrong) at every call site.
 */

export const GROUNDWORK_INDEX_PATH = "groundwork.json";

export function propertyDir(propertyId: string): string {
  return `properties/${propertyId}`;
}

export function visionPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/vision.json`;
}

export function propertyPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/property.json`;
}

export function valuesPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/values.json`;
}

export function descriptionPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/description.json`;
}

/** The property's maps, in order, with captions; the images are in the `maps/` folder beside it. */
export function mapsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/maps.json`;
}

export function mapImagePath(propertyId: string, fileName: string): string {
  return `${propertyDir(propertyId)}/maps/${fileName}`;
}

export function zonesPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/zones.json`;
}

export function assessmentPath(propertyId: string, guideline: string): string {
  return `${propertyDir(propertyId)}/assessments/${guideline}.json`;
}

/** The property's photo points; their photos are the ones in `photos/` that list the point. */
export function photoPointsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/photo-points.json`;
}

/** The folder of photos, each beside its same-name `.json` sidecar. */
export function photosDir(propertyId: string): string {
  return `${propertyDir(propertyId)}/photos`;
}

export function photoPath(propertyId: string, fileName: string): string {
  return `${photosDir(propertyId)}/${fileName}`;
}

/** Major goals and the reality check (template p. 10). */
export function goalsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/goals.json`;
}

/** Contacts (docs/margin-objects.md). */
export function contactsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/contacts.json`;
}

/** The user's references and changes to program links (docs/margin-objects.md). */
export function referencesPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/references.json`;
}

/** Field notes (an app addition — docs/field-notes.md). */
export function notesPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/notes.json`;
}

/** Annual reviews (an app addition — docs/annual-review.md). */
export function reviewsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/reviews.json`;
}

/** Priority actions, done or not (template pp. 11–13). */
export function actionsPath(propertyId: string): string {
  return `${propertyDir(propertyId)}/actions.json`;
}

/** Attachments: copied-in files and their sidecars (docs/margin-objects.md). */
export function attachmentsDir(propertyId: string): string {
  return `${propertyDir(propertyId)}/attachments`;
}

export function attachmentPath(propertyId: string, fileName: string): string {
  return `${attachmentsDir(propertyId)}/${fileName}`;
}
