import { describe, expect, it } from "vitest";
import { newNote } from "@/lib/schema/notes";
import { findNotes, matchesSearch, notesAt, notesByYear, notesInYear } from "./noteList";

const bluebirds = newNote({ id: "b", date: { year: 2026, month: 5 }, text: "Pair of western Bluebirds on the north fence.", places: ["zone:pasture", "assessment:wildlife"] });
const broom = newNote({ id: "s", date: { year: 2025, season: "spring" }, text: "Scotch broom seedlings on the road cut.", places: ["assessment:wildfire"] });
const creek = newNote({ id: "c", date: { year: 2026, month: 7, day: 3 }, text: "Creek dry at the crossing — earlier than last year.", places: ["point:creek"] });
const elk = newNote({ id: "e", text: "Élan of elk crossed the lower field.", places: [] });
const ALL = [broom, elk, bluebirds, creek];

describe("searching notes", () => {
  it("needs every word, in any order, ignoring case and accents", () => {
    expect(matchesSearch(bluebirds, "bluebirds fence")).toBe(true);
    expect(matchesSearch(bluebirds, "FENCE western")).toBe(true);
    expect(matchesSearch(bluebirds, "bluebirds creek")).toBe(false);
    expect(matchesSearch(elk, "elan")).toBe(true);
    expect(matchesSearch(elk, "   ")).toBe(true);
  });

  it("combines with the place filter, newest first", () => {
    expect(findNotes(ALL, "", null).map((n) => n.id)).toEqual(["c", "b", "s", "e"]);
    expect(findNotes(ALL, "the", null).map((n) => n.id)).toEqual(["c", "b", "s", "e"]);
    expect(findNotes(ALL, "the", "assessment:wildlife").map((n) => n.id)).toEqual(["b"]);
    expect(findNotes(ALL, "broom", "assessment:wildlife")).toEqual([]);
    expect(notesAt(ALL, "point:creek").map((n) => n.id)).toEqual(["c"]);
  });
});

describe("grouping notes", () => {
  it("puts them under their year, undated last", () => {
    expect(notesByYear(ALL).map((g) => [g.heading, g.notes.map((n) => n.id)])).toEqual([
      ["2026", ["c", "b"]],
      ["2025", ["s"]],
      ["Date not known", ["e"]],
    ]);
    expect(notesInYear(ALL, 2026).map((n) => n.id)).toEqual(["c", "b"]);
  });
});
