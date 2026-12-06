import { Button } from "@/components/ui/button";
import { FIXED_PAGES, isUsualOrder, orderedNav, type NavOrder } from "@/lib/navigation";
import { useUiStore } from "@/stores/ui";
import { ReorderList } from "./ReorderList";

/** `list` with the entry at `from` moved to `to`. */
function moved<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [entry] = next.splice(from, 1);
  next.splice(to, 0, entry!);
  return next;
}

/**
 * The sidebar's groups, and the pages in each, in the person's own order:
 * dragged or moved with the arrows, shown in the sidebar at once, kept on this
 * computer (docs/sidebar.md, *Your own order*).
 */
export function MenuOrderSection() {
  const navOrder = useUiStore((state) => state.navOrder);
  const setNavOrder = useUiStore((state) => state.setNavOrder);
  const resetNavOrder = useUiStore((state) => state.resetNavOrder);
  const groups = orderedNav(navOrder);
  const usual = isUsualOrder(navOrder);

  function moveGroup(from: number, to: number) {
    setNavOrder({ ...navOrder, groups: moved(groups, from, to).map((group) => group.id) });
  }

  function movePage(groupId: string, from: number, to: number) {
    const group = groups.find((candidate) => candidate.id === groupId);
    if (!group) return;
    const pages: NavOrder["pages"] = { ...navOrder.pages, [groupId]: moved(group.items, from, to).map((item) => item.to) };
    setNavOrder({ groups: groups.map((candidate) => candidate.id), pages });
  }

  return (
    <section aria-labelledby="menu-order-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="menu-order-heading" className="heading-2">
          Menu order
        </h2>
        <p className="mt-1 max-w-prose text-sm text-muted-foreground">
          Put the sidebar's groups, and the pages in each, in the order that suits you: drag a line by its grip, or use
          the arrows. Overview stays first, and Settings and Help last. The order is kept on this computer.
        </p>
      </div>
      <ReorderList
        label="Groups"
        items={groups.map((group) => ({ id: group.id, label: group.title }))}
        onMove={moveGroup}
        below={(groupId) => {
          const group = groups.find((candidate) => candidate.id === groupId);
          if (!group) return null;
          if (FIXED_PAGES.has(group.id)) {
            return (
              <p className="pb-1 pl-11 text-xs text-muted-foreground">
                Choose assessments, then your guidelines in the order chosen there.
              </p>
            );
          }
          return (
            <div className="pl-6">
              <ReorderList
                nested
                label={`Pages in ${group.title}`}
                items={group.items.map((item) => ({ id: item.to, label: item.label }))}
                onMove={(from, to) => movePage(group.id, from, to)}
              />
            </div>
          );
        }}
      />
      <div>
        <Button type="button" variant="outline" disabled={usual} onClick={resetNavOrder}>
          Reset to default menu order
        </Button>
      </div>
    </section>
  );
}
