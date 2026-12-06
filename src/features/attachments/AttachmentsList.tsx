import { useState } from "react";
import { LayoutGrid, List } from "lucide-react";
import { useSearchParams } from "react-router";
import { SaveStatus } from "@/components/SaveStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SELECT_CLASS } from "@/features/actions/actionText";
import { placeInfo, type PlaceContext } from "@/features/photos/photoList";
import { ATTACHMENT_CATEGORIES, ATTACHMENT_CATEGORY_LABELS, fileSize, type Attachment, type AttachmentCategory } from "@/lib/schema/attachment";
import { formatPlanDate } from "@/lib/schema/planDate";
import type { StorageAdapter } from "@/lib/storage/StorageAdapter";
import { usePlanStore } from "@/stores/plan";
import { AddAttachmentsButton } from "./AddAttachmentsButton";
import { AttachmentDialog } from "./AttachmentDialog";
import { AttachmentThumb } from "./AttachmentThumb";
import { findAttachments, matchingLine, type AttachmentSort } from "./attachmentList";

type View = "grid" | "list";
const VIEW_KEY = "groundwork:attachments-view";

/** The grid/list choice is remembered on this computer only (Decision A4) — not in the plan folder. */
function rememberedView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

interface AttachmentsListProps {
  adapter: StorageAdapter;
  propertyId: string;
  attachments: Attachment[];
  context: PlaceContext;
}

/**
 * Attachments (docs/margin-objects.md): the files kept with the plan, as a
 * grid or a list, searched by their details and the text inside PDFs, and
 * filtered by category. The search lives in the address, so Back returns to it.
 */
export function AttachmentsList({ adapter, propertyId, attachments, context }: AttachmentsListProps) {
  const saveStatus = usePlanStore((state) => state.saves.attachments.status);
  const saveError = usePlanStore((state) => state.saves.attachments.error);
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const category = (params.get("category") || null) as AttachmentCategory | null;
  const sort: AttachmentSort = params.get("sort") === "title" ? "title" : "date";
  const [view, setView] = useState<View>(rememberedView);
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = findAttachments(attachments, search, category, sort);
  const filtering = search.trim() !== "" || category !== null;

  function update(next: { q?: string; category?: string; sort?: string }) {
    const fresh = new URLSearchParams();
    const merged = { q: search, category: category ?? "", sort: sort === "title" ? "title" : "", ...next };
    for (const [key, value] of Object.entries(merged)) if (value) fresh.set(key, value);
    setParams(fresh, { replace: true, preventScrollReset: true });
  }

  function chooseView(next: View) {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Not remembered this time; it still switches.
    }
  }

  const placesOf = (a: Attachment) =>
    a.places.map((p) => placeInfo(p, context)?.label).filter(Boolean).join(" · ");
  const open = attachments.find((a) => a.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="heading-1">Attachments</h1>
        <p className="mt-2 max-w-prose text-sm text-muted-foreground">
          Files kept with your plan — deeds, surveys, permits, cost-share agreements, soil and water tests, receipts.
          Each is copied into your plan folder; the original stays where it was.
        </p>
        <div className="mt-2">
          <SaveStatus isDirty={false} status={saveStatus} error={saveError?.message} fallbackError="Couldn't save the attachment." />
        </div>
      </div>

      <AddAttachmentsButton adapter={adapter} places={[]} />

      {attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No files yet — add the papers that belong with your plan.</p>
      ) : (
        <section aria-labelledby="attachments-heading" className="flex flex-col gap-4">
          <h2 id="attachments-heading" className="sr-only">
            Your files
          </h2>
          <div role="search" className="flex flex-wrap items-end gap-3">
            <div className="grid min-w-48 flex-1 gap-1">
              <label htmlFor="attachments-search" className="text-sm text-foreground">
                Search files
              </label>
              <Input
                id="attachments-search"
                type="search"
                value={search}
                placeholder="deed, permit, nitrate…"
                onChange={(e) => update({ q: e.target.value })}
              />
            </div>
            <div className="grid gap-1">
              <label htmlFor="attachments-category" className="text-sm text-foreground">
                Category
              </label>
              <select id="attachments-category" className={SELECT_CLASS} value={category ?? ""} onChange={(e) => update({ category: e.target.value })}>
                <option value="">All categories</option>
                {ATTACHMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {ATTACHMENT_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            {filtering && (
              <Button type="button" variant="ghost" onClick={() => update({ q: "", category: "" })}>
                Clear
              </Button>
            )}
            <div className="ml-auto flex gap-1" role="group" aria-label="View">
              <Button type="button" variant={view === "grid" ? "secondary" : "ghost"} size="sm" aria-pressed={view === "grid"} onClick={() => chooseView("grid")}>
                <LayoutGrid aria-hidden="true" />
                Grid
              </Button>
              <Button type="button" variant={view === "list" ? "secondary" : "ghost"} size="sm" aria-pressed={view === "list"} onClick={() => chooseView("list")}>
                <List aria-hidden="true" />
                List
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground" role="status">
            {filtering
              ? `${shown.length} of ${attachments.length} ${attachments.length === 1 ? "file" : "files"}`
              : `${attachments.length} ${attachments.length === 1 ? "file" : "files"}`}
          </p>

          {shown.length === 0 ? (
            <p className="text-sm text-muted-foreground">No files match.</p>
          ) : view === "grid" ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-4" aria-label="Files">
              {shown.map((a) => {
                const line = matchingLine(a, search);
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(a.id)}
                      className="flex w-full flex-col gap-1.5 rounded-md text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <AttachmentThumb adapter={adapter} propertyId={propertyId} attachment={a} className="aspect-[4/3] w-full overflow-hidden rounded-md border border-border bg-muted" />
                      <span className="line-clamp-2 text-sm font-medium text-foreground">{a.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {[ATTACHMENT_CATEGORY_LABELS[a.category], a.date && formatPlanDate(a.date)].filter(Boolean).join(" · ")}
                      </span>
                      {line && <span className="line-clamp-2 text-xs text-muted-foreground italic">{line}</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                    <button type="button" className="underline-offset-2 hover:underline" onClick={() => update({ sort: "title" })} aria-pressed={sort === "title"}>
                      Title{sort === "title" ? " ↓" : ""}
                    </button>
                  </th>
                  <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                    Category
                  </th>
                  <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                    <button type="button" className="underline-offset-2 hover:underline" onClick={() => update({ sort: "" })} aria-pressed={sort === "date"}>
                      Date{sort === "date" ? " ↓" : ""}
                    </button>
                  </th>
                  <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                    Size
                  </th>
                  <th scope="col" className="border-b border-border px-2 py-2 font-medium">
                    In your plan
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((a) => {
                  const line = matchingLine(a, search);
                  return (
                    <tr key={a.id}>
                      <th scope="row" className="border-b border-border px-2 py-2 text-left font-normal">
                        <button type="button" className="text-left underline-offset-2 hover:underline" onClick={() => setOpenId(a.id)}>
                          {a.title}
                        </button>
                        {line && <span className="block text-xs text-muted-foreground italic">{line}</span>}
                      </th>
                      <td className="border-b border-border px-2 py-2">{ATTACHMENT_CATEGORY_LABELS[a.category]}</td>
                      <td className="border-b border-border px-2 py-2 tabular-nums">{a.date ? formatPlanDate(a.date) : ""}</td>
                      <td className="border-b border-border px-2 py-2 tabular-nums">{fileSize(a.size)}</td>
                      <td className="border-b border-border px-2 py-2 text-muted-foreground">{placesOf(a)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}

      <AttachmentDialog adapter={adapter} propertyId={propertyId} attachment={open} onClose={() => setOpenId(null)} />
    </div>
  );
}
