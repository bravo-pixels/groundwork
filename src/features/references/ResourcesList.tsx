import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { ExternalLink } from "@/components/ExternalLink";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { guideline } from "@/lib/schema/guidelines";
import type { References } from "@/lib/schema/references";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { matchesWords } from "@/lib/search";
import { usePlanStore } from "@/stores/plan";
import { correctLink, restoreLink, retireLink } from "./programLinkChanges";
import { ProgramLinkForm } from "./ProgramLinkForm";
import { bibliography, citationText, citedPublications, findCitations, type Citation } from "./referenceLinks";

const linkClass = "underline underline-offset-2 hover:text-foreground";

/** A citation in bibliography style: authors, year, title in italics, the rest. */
function CitationText({ c }: { c: Citation }) {
  const rest = [c.edition, c.number, c.publisher].filter(Boolean).join(". ");
  return (
    <span className="font-serif">
      {c.authors ? `${c.authors}. ` : ""}
      {c.year ?? "n.d."}.{" "}
      {c.container ? (
        <>
          “{c.title}.” In <i>{c.container}</i>
        </>
      ) : (
        <i>{c.title}</i>
      )}
      {rest && `. ${rest}`}.
    </span>
  );
}

/**
 * Resources (docs/margin-objects.md): the program's own publications as a
 * bibliography — the plan, the eight guidelines, the course readings by
 * week — and the other OSU publications the guidelines cite. Read-only, but
 * a link that moved can be corrected (or one added where there was none).
 */
export function ResourcesList({ adapter, references }: { adapter: StorageAdapter; references: References }) {
  const saveReferences = usePlanStore((state) => state.saveReferences);
  const saveStatus = usePlanStore((state) => state.saves.references.status);
  const saveError = usePlanStore((state) => state.saves.references.error);
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const all = bibliography(references);
  const shown = findCitations(all, search);
  const citedShown = citedPublications(references).filter((p) => matchesWords(`${p.number} ${p.title}`, search));

  const save = (programLinks: References["programLinks"]) =>
    saveReferences(adapter, { references: references.references, programLinks }).then((ok) => {
      if (ok) setEditingKey(null);
      return ok;
    });

  async function copy(c: Citation) {
    try {
      await navigator.clipboard.writeText(citationText(c));
      setCopied(c.key);
    } catch {
      setCopied(null);
    }
  }

  const entry = (c: Citation) => (
    <li key={c.key} className={c.retired ? "opacity-60" : undefined}>
      <div className="flex items-start justify-between gap-3 text-sm">
        <div className="min-w-0">
          <CitationText c={c} />
          {c.url && !c.retired && (
            <>
              {" "}
              <ExternalLink href={c.url} className={`${linkClass} break-all text-muted-foreground`}>
                {c.url}
              </ExternalLink>
            </>
          )}
          {c.retired && <span className="text-xs text-muted-foreground"> (link retired)</span>}
          {c.changed && <span className="text-xs text-muted-foreground"> (you changed this link)</span>}
          {(c.note || c.guideline) && (
            <p className="text-xs text-muted-foreground">
              {c.note}
              {c.guideline && (
                <>
                  {" "}
                  <Link to={`/assessments/${c.guideline}`} className={linkClass}>
                    Open the {guideline(c.guideline).shortTitle} assessment
                  </Link>
                </>
              )}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          <Button type="button" variant="ghost" size="xs" className="text-muted-foreground" aria-label={`Copy citation: ${c.title}`} onClick={() => void copy(c)}>
            {copied === c.key ? "Copied" : "Copy citation"}
          </Button>
          <Button type="button" variant="ghost" size="xs" className="text-muted-foreground" aria-label={`Edit link: ${c.title}`} onClick={() => setEditingKey(c.key)}>
            Edit link
          </Button>
        </div>
      </div>
      {editingKey === c.key && (
        <div className="mt-2">
          <ProgramLinkForm
            title={c.title}
            url={c.url}
            original={c.original}
            changed={c.changed}
            retired={c.retired}
            onCorrect={(fields) => save(correctLink(references.programLinks, c.key, c.original, fields))}
            onRetire={() => save(retireLink(references.programLinks, c.key))}
            onRestore={() => save(restoreLink(references.programLinks, c.key))}
            onCancel={() => setEditingKey(null)}
          />
        </div>
      )}
    </li>
  );

  const groups: { id: string; title: string; items: Citation[] }[] = [
    { id: "plan", title: "The plan", items: shown.filter((c) => c.group === "plan") },
    { id: "guidelines", title: "Rural Resource Guidelines", items: shown.filter((c) => c.group === "guidelines") },
    ...[...new Set(shown.filter((c) => c.group === "readings").map((c) => c.week!))].map((week) => ({
      id: `week-${week}`,
      title: `Course readings — week ${week}`,
      items: shown.filter((c) => c.group === "readings" && c.week === week),
    })),
  ].filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Resources</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          The Land Steward program's own publications and the course readings, as a bibliography. Working links for
          each section of your plan are on{" "}
          <Link to="/references" className="text-foreground underline underline-offset-2">
            References
          </Link>
          .
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save the change." />
        </div>
      </div>

      <div role="search" className="flex flex-wrap items-end gap-3">
        <div className="grid min-w-48 flex-1 gap-1">
          <label htmlFor="resources-search" className="text-sm text-foreground">
            Search resources
          </label>
          <Input
            id="resources-search"
            type="search"
            value={search}
            placeholder="oak, grazing, Leopold…"
            onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true, preventScrollReset: true })}
          />
        </div>
        {search && (
          <Button type="button" variant="ghost" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
            Clear
          </Button>
        )}
      </div>

      {groups.length === 0 && citedShown.length === 0 && <p className="text-sm text-muted-foreground">Nothing matches.</p>}

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`bib-${group.id}`} className="flex flex-col gap-3">
          <h2 id={`bib-${group.id}`} className="heading-2">
            {group.title}
          </h2>
          <ul className="flex flex-col gap-3">{group.items.map(entry)}</ul>
        </section>
      ))}

      {citedShown.length > 0 && (
        <section aria-labelledby="bib-cited" className="flex flex-col gap-3">
          <h2 id="bib-cited" className="heading-2">
            Other OSU publications the guidelines cite
          </h2>
          <ul className="flex flex-col gap-2">
            {citedShown.map((p) => (
              <li key={p.number} className="text-sm">
                <ExternalLink href={p.url} className={linkClass}>
                  {p.number}, <i>{p.title}</i>
                </ExternalLink>{" "}
                <span className="text-xs text-muted-foreground">
                  cited in{" "}
                  {p.citedIn.map((id, index) => (
                    <span key={id}>
                      {index > 0 && ", "}
                      <Link to={`/references?section=assessment:${id}`} className={linkClass}>
                        {guideline(id).shortTitle}
                      </Link>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
