import { describe, expect, it } from "vitest";
import { applyOrder, isUsualOrder, NAV_GROUPS, orderedNav, parseNavOrder, USUAL_ORDER } from "./navigation";

const ids = (list: { id: string }[]) => list.map((entry) => entry.id);
const letters = ["a", "b", "c", "d"].map((id) => ({ id }));

describe("applyOrder", () => {
  it("keeps the usual order with no order given", () => {
    expect(ids(applyOrder(letters, (x) => x.id, undefined))).toEqual(["a", "b", "c", "d"]);
  });

  it("follows the order, skipping names that are gone", () => {
    expect(ids(applyOrder(letters, (x) => x.id, ["d", "gone", "b", "a", "c"]))).toEqual(["d", "b", "a", "c"]);
  });

  it("puts what the order doesn't name after what comes before it usually", () => {
    // "c" is new since the order was saved: it follows "b", wherever "b" went.
    expect(ids(applyOrder(letters, (x) => x.id, ["b", "d", "a"]))).toEqual(["b", "c", "d", "a"]);
    // "a" is new and first usually: it goes first.
    expect(ids(applyOrder(letters, (x) => x.id, ["d", "c", "b"]))).toEqual(["a", "d", "c", "b"]);
  });
});

describe("the sidebar in the person's order", () => {
  it("is the usual order by default", () => {
    expect(orderedNav(USUAL_ORDER)).toEqual(NAV_GROUPS);
    expect(isUsualOrder(USUAL_ORDER)).toBe(true);
  });

  it("moves groups, and pages within their group", () => {
    const groups = ["monitoring", "plan", "property", "vision", "assessments", "records"];
    const order = { groups, pages: { plan: ["/timeline", "/goals"] } };
    const nav = orderedNav(order);
    expect(nav.map((group) => group.id)).toEqual(groups);
    expect(nav[1]!.items.map((item) => item.to)).toEqual(["/timeline", "/project-record", "/goals", "/actions"]);
    expect(isUsualOrder(order)).toBe(false);
  });

  it("never reorders the assessments group's pages", () => {
    const nav = orderedNav({ groups: [], pages: { assessments: ["/nowhere"] } });
    expect(nav.find((group) => group.id === "assessments")!.items.map((item) => item.to)).toEqual(["/assessments"]);
  });

  it("reads the saved order, and anything unreadable as the usual order", () => {
    expect(parseNavOrder(null)).toEqual(USUAL_ORDER);
    expect(parseNavOrder("not json")).toEqual(USUAL_ORDER);
    expect(parseNavOrder("[1,2]")).toEqual({ groups: [], pages: {} });
    expect(parseNavOrder('{"groups":["plan",3],"pages":{"plan":["/goals"],"x":"no"}}')).toEqual({
      groups: ["plan"],
      pages: { plan: ["/goals"], x: [] },
    });
  });
});
