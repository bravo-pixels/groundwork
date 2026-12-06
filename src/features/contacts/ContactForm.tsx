import { useUnsavedChanges } from "@/components/useUnsavedChanges";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SELECT_CLASS } from "@/features/actions/actionText";
import { CONTACT_KIND_LABELS, CONTACT_KINDS, type Contact, type ContactKind } from "@/lib/schema/contacts";

export type ContactFields = Omit<Contact, "id" | "createdAt" | "updatedAt">;

interface ContactFormProps {
  /** The contact being edited, or nothing for a new one. */
  contact?: Contact;
  submitLabel: string;
  /** Resolves `true` once saved. */
  onSave: (fields: ContactFields) => Promise<boolean>;
  onCancel: () => void;
  /** Shown beside Save and Cancel — Delete, when editing. */
  extra?: React.ReactNode;
}

const EMPTY: ContactFields = {
  name: "",
  organization: "",
  role: "",
  kind: null,
  phone: "",
  email: "",
  address: "",
  website: "",
  notes: "",
};

/** A contact's details. Only the name is required. */
export function ContactForm({ contact, submitLabel, onSave, onCancel, extra }: ContactFormProps) {
  const id = useId();
  const [initial] = useState<ContactFields>(() => (contact ? { ...contact } : EMPTY));
  const [fields, setFields] = useState<ContactFields>(initial);
  useUnsavedChanges(JSON.stringify(fields) !== JSON.stringify(initial));
  const [showErrors, setShowErrors] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const nameError = fields.name.trim() === "" ? "Give the contact a name." : undefined;
  const set = <K extends keyof ContactFields>(key: K, value: ContactFields[K]) => setFields((f) => ({ ...f, [key]: value }));

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setShowErrors(true);
    if (nameError) return;
    setIsSaving(true);
    const trimmed = Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, typeof value === "string" ? value.trim() : value]),
    ) as ContactFields;
    await onSave(trimmed);
    setIsSaving(false);
  }

  const text = (key: "organization" | "role" | "phone" | "email" | "website", label: string, type = "text") => (
    <div className="grid gap-1">
      <label htmlFor={`${id}-${key}`} className="text-sm text-foreground">
        {label}
      </label>
      <Input id={`${id}-${key}`} type={type} value={fields[key]} onChange={(event) => set(key, event.target.value)} />
    </div>
  );

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      <div className="grid gap-1">
        <label htmlFor={`${id}-name`} className="text-sm font-medium text-foreground">
          Name
        </label>
        <Input
          id={`${id}-name`}
          value={fields.name}
          aria-invalid={showErrors && !!nameError}
          aria-describedby={showErrors && nameError ? `${id}-name-error` : undefined}
          onChange={(event) => set("name", event.target.value)}
        />
        {showErrors && nameError && (
          <p id={`${id}-name-error`} role="alert" className="text-sm text-destructive">
            {nameError}
          </p>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {text("organization", "Organization")}
        {text("role", "Role")}
        {text("phone", "Phone", "tel")}
        {text("email", "Email", "email")}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-1">
          <label htmlFor={`${id}-kind`} className="text-sm text-foreground">
            Kind
          </label>
          <select
            id={`${id}-kind`}
            className={SELECT_CLASS}
            value={fields.kind ?? ""}
            onChange={(event) => set("kind", (event.target.value || null) as ContactKind | null)}
          >
            <option value="">—</option>
            {CONTACT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {CONTACT_KIND_LABELS[kind]}
              </option>
            ))}
          </select>
        </div>
        {text("website", "Website", "url")}
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-address`} className="text-sm text-foreground">
          Address
        </label>
        <Textarea id={`${id}-address`} rows={2} value={fields.address} onChange={(event) => set("address", event.target.value)} />
      </div>
      <div className="grid gap-1">
        <label htmlFor={`${id}-notes`} className="text-sm text-foreground">
          Notes
        </label>
        <Textarea id={`${id}-notes`} rows={3} value={fields.notes} onChange={(event) => set("notes", event.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        {extra}
      </div>
    </form>
  );
}
