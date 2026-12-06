import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELECT_CLASS } from "@/features/actions/actionText";
import type { GuidelineId } from "@/lib/schema/assessmentGuideline";
import { newReference, type References, type ReferenceSection } from "@/lib/schema/references";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { LinkRow } from "./LinkRow";
import { correctLink, restoreLink, retireLink } from "./programLinkChanges";
import { ProgramLinkForm } from "./ProgramLinkForm";
import { ReferenceForm, type ReferenceFields } from "./ReferenceForm";
import { findReferences, referenceSections, type LinkItem, type ReferenceSectionGroup } from "./referenceLinks";

interface ReferencesListProps {
  adapter: StorageAdapter;
  chosen: GuidelineId[];
  references: References;
}

/**
 * References (docs/margin-objects.md): every working link, grouped by the
 * plan's sections, each linking back — the guidelines' references, videos
 * and related guidelines, EM 9335's own, and yours. Program links can be
 * corrected, retired or restored as they move or go dead.
 */
export function ReferencesList({ adapter, chosen, references }: ReferencesListProps) {
  const saveReferences = usePlanStore((state) => state.saveReferences);
  const saveStatus = usePlanStore((state) => state.saves.references.status);
  const saveError = usePlanStore((state) => state.saves.references.error);
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const only = (params.get("section") || null) as ReferenceSection | null;
  const [adding, setAdding] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const sections = referenceSections(chosen, references);
  const shown = findReferences(sections, search, only);
  const sectionChoices = sections.map((s) => ({ section: s.section, title: s.title }));

  function update(next: { q: string; section: string }) {
    const fresh = new URLSearchParams();
    if (next.q) fresh.set("q", next.q);
    if (next.section) fresh.set("section", next.section);
    setParams(fresh, { replace: true, preventScrollReset: true });
  }

  const save = (changes: Partial<Pick<References, "references" | "programLinks">>) =>
    saveReferences(adapter, { references: references.references, programLinks: references.programLinks, ...changes });

  async function add(fields: ReferenceFields) {
    const ok = await save({ references: [...references.references, newReference(fields.title, fields)] });
    if (ok) setAdding(false);
    return ok;
  }

  async function done(promise: Promise<boolean>) {
    const ok = await promise;
    if (ok) setEditingKey(null);
    return ok;
  }

  const row = (item: LinkItem) => {
    if (editingKey !== item.key) return <LinkRow item={item} onEdit={() => setEditingKey(item.key)} />;
    if (item.reference) {
      const reference = item.reference;
      return (
        <ReferenceForm
          reference={reference}
          sections={sectionChoices}
          submitLabel="Save reference"
          onSave={(fields) =>
            done(
              save({
                references: references.references.map((r) =>
                  r.id === reference.id ? { ...r, ...fields, updatedAt: new Date().toISOString() } : r,
                ),
              }),
            )
          }
          onCancel={() => setEditingKey(null)}
          extra={
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => void done(save({ references: references.references.filter((r) => r.id !== reference.id) }))}
            >
              Delete reference
            </Button>
          }
        />
      );
    }
    return (
      <ProgramLinkForm
        title={item.title}
        url={item.url}
        original={item.original!}
        changed={item.changed}
        retired={item.retired}
        onCorrect={(fields) => done(save({ programLinks: correctLink(references.programLinks, item.key, item.original!, fields) }))}
        onRetire={() => done(save({ programLinks: retireLink(references.programLinks, item.key) }))}
        onRestore={() => done(save({ programLinks: restoreLink(references.programLinks, item.key) }))}
        onCancel={() => setEditingKey(null)}
      />
    );
  };

  const body = (s: ReferenceSectionGroup) => (
    <>
      {s.groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-2">
          <h3 className="text-sm font-medium text-muted-foreground">{group.label}</h3>
          <ul className="flex flex-col gap-2">
            {group.items.map((item) => (
              <li key={item.key}>{row(item)}</li>
            ))}
          </ul>
        </div>
      ))}
      {s.groups.length === 0 && s.retired.length === 0 && <p className="text-sm text-muted-foreground">No links here yet.</p>}
      {s.retired.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">Retired links ({s.retired.length})</summary>
          <ul className="mt-2 flex flex-col gap-2 opacity-70">
            {s.retired.map((item) => (
              <li key={item.key}>{row(item)}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  );

  const openSections = shown.filter((s) => s.open || only !== null || search.trim() !== "");
  const folded = shown.filter((s) => !(s.open || only !== null || search.trim() !== ""));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">References</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Every link in your plan, by section: the guidelines' references and videos, EM 9335's mapping and photo
          tools, and your own. When a program link moves or stops working, correct it or retire it here.
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save your references." />
        </div>
      </div>

      {adding ? (
        <section aria-labelledby="new-reference-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3">
          <h2 id="new-reference-heading" className="heading-2">
            New reference
          </h2>
          <ReferenceForm
            section={only ?? "general"}
            sections={sectionChoices}
            submitLabel="Add reference"
            onSave={add}
            onCancel={() => setAdding(false)}
          />
        </section>
      ) : (
        <div>
          <Button type="button" onClick={() => setAdding(true)}>
            Add a reference
          </Button>
        </div>
      )}

      <div role="search" className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-48 flex-1 gap-1">
          <label htmlFor="references-search" className="text-sm text-foreground">
            Search references
          </label>
          <Input
            id="references-search"
            type="search"
            value={search}
            placeholder="fuel, buffer, soil test…"
            onChange={(e) => update({ q: e.target.value, section: only ?? "" })}
          />
        </div>
        <div className="grid gap-1">
          <label htmlFor="references-section" className="text-sm text-foreground">
            Section
          </label>
          <select
            id="references-section"
            className={SELECT_CLASS}
            value={only ?? ""}
            onChange={(e) => update({ q: search, section: e.target.value })}
          >
            <option value="">All sections</option>
            {sectionChoices.map((s) => (
              <option key={s.section} value={s.section}>
                {s.title}
              </option>
            ))}
          </select>
        </div>
        {(search || only) && (
          <Button type="button" variant="ghost" onClick={() => update({ q: "", section: "" })}>
            Clear
          </Button>
        )}
      </div>

      {shown.length === 0 && <p className="text-sm text-muted-foreground">No links match.</p>}

      {openSections.map((s) => (
        <section key={s.section} aria-labelledby={`refs-${s.section}`} className="flex flex-col gap-3">
          <div className="heading-row flex flex-wrap items-baseline justify-between gap-2">
            <h2 id={`refs-${s.section}`} className="heading-2">
              {s.title}
            </h2>
            <span className="text-sm">
              {s.backLinks.map((link, index) => (
                <span key={link.to}>
                  {index > 0 && " · "}
                  <Link to={link.to} className="text-muted-foreground underline underline-offset-2 hover:text-foreground">
                    {link.label}
                  </Link>
                </span>
              ))}
            </span>
          </div>
          {body(s)}
        </section>
      ))}

      {folded.length > 0 && (
        <details className="flex flex-col gap-3">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            {folded.length} more {folded.length === 1 ? "guideline" : "guidelines"}, not chosen for your property
          </summary>
          <div className="mt-4 flex flex-col gap-8">
            {folded.map((s) => (
              <section key={s.section} aria-labelledby={`refs-${s.section}`} className="flex flex-col gap-3">
                <div className="heading-row flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id={`refs-${s.section}`} className="heading-2">
                    {s.title}
                  </h2>
                </div>
                {body(s)}
              </section>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
