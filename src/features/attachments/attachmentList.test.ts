import { describe, expect, it } from "vitest";
import type { Attachment } from "@/lib/schema/attachment";
import { attachmentKind, attachmentsAt, findAttachments, matchingLine } from "./attachmentList";

function attachment(id: string, fields: Partial<Attachment>): Attachment {
  return {
    schemaVersion: 1,
    id,
    file: `${id}.pdf`,
    title: id,
    category: "other",
    date: null,
    notes: "",
    places: [],
    originalName: `${id}.pdf`,
    size: 10,
    type: "application/pdf",
    text: "",
    addedAt: "2026-11-06T00:00:00.000Z",
    ...fields,
  };
}

const well = attachment("well", {
  title: "Well water test",
  category: "reports",
  date: { year: 2026, month: 9, day: 12 },
  text: "Example Water Lab\nTotal coliform: absent\nNitrate as N 2.1 mg/L, below the 10 mg/L limit",
  places: ["action:well"],
});
const deed = attachment("deed", { title: "Warranty deed", category: "legal", date: { year: 2019 } });
const survey = attachment("survey", { title: "Survey map", category: "maps", type: "image/png", file: "survey.png" });

describe("finding attachments", () => {
  it("searches the details and a PDF's text, newest first, undated last", () => {
    expect(findAttachments([deed, survey, well], "", null).map((a) => a.id)).toEqual(["well", "deed", "survey"]);
    expect(findAttachments([deed, survey, well], "nitrate", null).map((a) => a.id)).toEqual(["well"]);
    expect(findAttachments([deed, survey, well], "legal", null).map((a) => a.id)).toEqual(["deed"]);
    expect(findAttachments([deed, survey, well], "", "maps").map((a) => a.id)).toEqual(["survey"]);
    expect(findAttachments([deed, survey, well], "", null, "title").map((a) => a.id)).toEqual(["survey", "deed", "well"]);
  });

  it("shows the line a text match came from, not when the details match", () => {
    expect(matchingLine(well, "nitrate")).toBe("Nitrate as N 2.1 mg/L, below the 10 mg/L limit");
    expect(matchingLine(well, "well")).toBeNull();
    expect(matchingLine(well, "")).toBeNull();
  });

  it("lists a place's attachments and tells how to show each", () => {
    expect(attachmentsAt([deed, well], "action:well").map((a) => a.id)).toEqual(["well"]);
    expect([attachmentKind(well), attachmentKind(survey), attachmentKind({ type: "text/csv" })]).toEqual(["pdf", "image", "other"]);
  });
});
