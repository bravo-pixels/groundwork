import { guideline, isGuidelineId } from "@/lib/schema/guidelines";

/** What each of a property's files holds, in the words the sidebar uses. */
const FILES: Record<string, string> = {
  "groundwork.json": "the plan's list of properties",
  "property.json": "your property information",
  "description.json": "your property description",
  "vision.json": "your vision",
  "values.json": "your stewardship values",
  "zones.json": "your zones",
  "maps.json": "your list of maps",
  "photo-points.json": "your photo points",
  "goals.json": "your goals",
  "actions.json": "your actions",
  "reviews.json": "your annual reviews",
  "notes.json": "your field notes",
  "contacts.json": "your contacts",
  "references.json": "your references",
};

/**
 * A plan file's path ("properties/<id>/contacts.json") as words a landowner
 * would recognise ("your contacts"), for the screen shown when a plan won't
 * open (docs/audit-2026-11.md, A-01).
 */
export function planFileLabel(path: string): string {
  const parts = path.split("/");
  const name = parts[parts.length - 1] ?? "";
  const folder = parts[parts.length - 2];
  if (folder === "assessments") {
    const id = name.replace(/\.json$/, "");
    return isGuidelineId(id) ? `your ${guideline(id).title} assessment` : "one of your resource assessments";
  }
  return FILES[name] ?? "one of the plan's files";
}
