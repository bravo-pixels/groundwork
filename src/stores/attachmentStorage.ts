import { AttachmentSchema, attachmentSidecarName, type Attachment } from "@/lib/schema/attachment";
import { attachmentPath, attachmentsDir } from "@/lib/schema/planPaths";
import type { StorageAdapter, StorageError } from "@/lib/storage/StorageAdapter";

export interface AttachmentLibrary {
  attachments: Attachment[];
  unreadable: { sidecar: string; error: StorageError }[];
}

/**
 * Every sidecar in the property's `attachments/` folder — none, not an error,
 * if the folder doesn't exist yet. As with photos, a sidecar that can't be
 * read, names another file, or repeats an id goes in `unreadable`, and a file
 * with no sidecar isn't part of the plan.
 */
export async function loadAttachments(
  adapter: StorageAdapter,
  propertyId: string,
): Promise<{ ok: true; value: AttachmentLibrary } | { ok: false; error: StorageError }> {
  const listing = await adapter.listDir(attachmentsDir(propertyId));
  if (!listing.ok) {
    if (listing.error.code === "not-found") return { ok: true, value: { attachments: [], unreadable: [] } };
    return listing;
  }
  const library: AttachmentLibrary = { attachments: [], unreadable: [] };
  const ids = new Set<string>();
  const sidecars = listing.value
    .filter((entry) => !entry.isDirectory && entry.name.endsWith(".json"))
    .map((entry) => entry.name)
    .sort();
  for (const sidecar of sidecars) {
    const read = await adapter.readJson(attachmentPath(propertyId, sidecar), AttachmentSchema);
    if (!read.ok) library.unreadable.push({ sidecar, error: read.error });
    else if (attachmentSidecarName(read.value.file) !== sidecar)
      library.unreadable.push({
        sidecar,
        error: { code: "schema-validation", message: `This sidecar describes "${read.value.file}", not its own file.` },
      });
    else if (ids.has(read.value.id))
      library.unreadable.push({ sidecar, error: { code: "schema-validation", message: "Another attachment already has this id." } });
    else {
      ids.add(read.value.id);
      library.attachments.push(read.value);
    }
  }
  return { ok: true, value: library };
}

export function writeAttachmentSidecar(adapter: StorageAdapter, propertyId: string, attachment: Attachment) {
  return adapter.writeJson(attachmentPath(propertyId, attachmentSidecarName(attachment.file)), AttachmentSchema, attachment);
}

/** A new id and the file name it gives, checked against the names in use and the folder itself. */
export async function unusedAttachmentName(
  adapter: StorageAdapter,
  propertyId: string,
  taken: Set<string>,
  nameFor: (id: string) => string,
): Promise<{ ok: true; value: { id: string; file: string } } | { ok: false; error: StorageError }> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const id = crypto.randomUUID();
    const file = nameFor(id);
    if (taken.has(file) || taken.has(attachmentSidecarName(file))) continue;
    const exists = await adapter.exists(attachmentPath(propertyId, file));
    if (!exists.ok) return exists;
    const sidecarExists = await adapter.exists(attachmentPath(propertyId, attachmentSidecarName(file)));
    if (!sidecarExists.ok) return sidecarExists;
    if (!exists.value && !sidecarExists.value) return { ok: true, value: { id, file } };
  }
  return { ok: false, error: { code: "io-error", message: "Couldn't find an unused file name for an attachment." } };
}
