/**
 * The sidebar's groups and pages (docs/sidebar.md), and the order the person
 * chose for them in Settings (*Your own order*). Overview, Settings and Help
 * aren't in a group and never move; under Resource assessments, *Choose
 * assessments* comes first and the chosen guidelines follow it, in the order
 * chosen there.
 */
export interface NavGroup {
  id: string;
  title: string;
  /** `manages`: the page that manages the rest of the group (Choose assessments), set apart (docs/sidebar.md). */
  items: { to: string; label: string; status: boolean; manages?: boolean }[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: "property",
    title: "Your property",
    items: [
      { to: "/property", label: "Property", status: true },
      { to: "/map", label: "Map and zones", status: true },
      { to: "/description", label: "Property description", status: true },
    ],
  },
  {
    id: "vision",
    title: "Your vision",
    items: [
      // Worksheet 1 feeds the vision (EM 9335 p. 3).
      { to: "/values", label: "Stewardship values", status: true },
      { to: "/vision", label: "Vision", status: true },
    ],
  },
  // The chooser, then the chosen guidelines, filled in below.
  {
    id: "assessments",
    title: "Resource assessments",
    items: [{ to: "/assessments", label: "Choose assessments", status: true, manages: true }],
  },
  {
    id: "plan",
    title: "Your plan",
    items: [
      { to: "/goals", label: "Goals", status: true },
      { to: "/actions", label: "Priority actions", status: true },
      { to: "/timeline", label: "Timeline", status: false },
      { to: "/project-record", label: "Project record", status: false },
    ],
  },
  {
    id: "monitoring",
    title: "Monitoring",
    items: [
      { to: "/photos", label: "Photos", status: false },
      { to: "/notes", label: "Field notes", status: false },
      { to: "/review", label: "Annual review", status: true },
    ],
  },
  {
    // What you keep alongside the plan (docs/margin-objects.md).
    id: "records",
    title: "Records",
    items: [
      { to: "/contacts", label: "Contacts", status: false },
      { to: "/references", label: "References", status: false },
      { to: "/attachments", label: "Attachments", status: false },
      { to: "/resources", label: "Resources", status: false },
    ],
  },
];

/** The person's own order: group ids, and page paths per group id. Empty means the usual order. */
export interface NavOrder {
  groups: string[];
  pages: Record<string, string[]>;
}

export const USUAL_ORDER: NavOrder = { groups: [], pages: {} };

/** Groups whose pages keep their own order (the assessments' come from the assessments page). */
export const FIXED_PAGES = new Set(["assessments"]);

/**
 * `items` in `order`. Anything `order` doesn't name (added in a later version)
 * goes after whatever comes before it in the usual order; names that are gone
 * are skipped.
 */
export function applyOrder<T extends object>(items: T[], key: (item: T) => string, order: string[] | undefined): T[] {
  if (!order || order.length === 0) return items;
  const byKey = new Map(items.map((item) => [key(item), item]));
  const result = [...new Set(order)].flatMap((name) => {
    const item = byKey.get(name);
    return item === undefined ? [] : [item];
  });
  items.forEach((item, i) => {
    if (result.includes(item)) return;
    const before = items
      .slice(0, i)
      .reverse()
      .find((earlier) => result.includes(earlier));
    result.splice(before === undefined ? 0 : result.indexOf(before) + 1, 0, item);
  });
  return result;
}

/** The groups, each with its pages, in the person's order. */
export function orderedNav(order: NavOrder, groups: NavGroup[] = NAV_GROUPS): NavGroup[] {
  return applyOrder(groups, (group) => group.id, order.groups).map((group) =>
    FIXED_PAGES.has(group.id) ? group : { ...group, items: applyOrder(group.items, (item) => item.to, order.pages[group.id]) },
  );
}

/** Whether `order` puts everything where the usual order does. */
export function isUsualOrder(order: NavOrder, groups: NavGroup[] = NAV_GROUPS): boolean {
  return JSON.stringify(orderedNav(order, groups)) === JSON.stringify(groups);
}

/** The order saved on this computer, or the usual one for anything unreadable. */
export function parseNavOrder(stored: string | null): NavOrder {
  if (!stored) return USUAL_ORDER;
  try {
    const value: unknown = JSON.parse(stored);
    if (typeof value !== "object" || value === null) return USUAL_ORDER;
    const { groups, pages } = value as { groups?: unknown; pages?: unknown };
    const strings = (list: unknown): string[] =>
      Array.isArray(list) ? list.filter((entry): entry is string => typeof entry === "string") : [];
    const pageOrder: Record<string, string[]> = {};
    if (typeof pages === "object" && pages !== null) {
      for (const [id, list] of Object.entries(pages)) pageOrder[id] = strings(list);
    }
    return { groups: strings(groups), pages: pageOrder };
  } catch {
    return USUAL_ORDER;
  }
}
