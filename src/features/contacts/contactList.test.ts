import { describe, expect, it } from "vitest";
import { newAction } from "@/lib/schema/actions";
import { newContact } from "@/lib/schema/contacts";
import { actionsFor, contactsOf, findContacts, telHref, websiteHref } from "./contactList";

const dale = newContact("Dale Example", { id: "dale", organization: "Jackson SWCD", role: "District conservationist", kind: "agency", phone: "541-555-0100" });
const zoe = newContact("Zoë Field", { id: "zoe", kind: "neighbor", notes: "Has a brush chipper she lends." });
const anna = newContact("anna Forester", { id: "anna", kind: "professional", email: "anna@example.com" });

describe("finding contacts", () => {
  it("searches every field for every word, by name", () => {
    expect(findContacts([zoe, dale, anna], "", null).map((c) => c.id)).toEqual(["anna", "dale", "zoe"]);
    expect(findContacts([zoe, dale, anna], "swcd conservationist", null).map((c) => c.id)).toEqual(["dale"]);
    expect(findContacts([zoe, dale, anna], "zoe chipper", null).map((c) => c.id)).toEqual(["zoe"]);
    expect(findContacts([zoe, dale, anna], "5415550100", null).map((c) => c.id)).toEqual(["dale"]);
    expect(findContacts([zoe, dale, anna], "neighbor", null).map((c) => c.id)).toEqual(["zoe"]);
  });

  it("narrows to a kind", () => {
    expect(findContacts([zoe, dale, anna], "", "professional").map((c) => c.id)).toEqual(["anna"]);
  });
});

describe("contacts and actions", () => {
  it("links both ways, ignoring contacts that are gone", () => {
    const fence = newAction("Fence the creek", { contactIds: ["dale", "gone"] });
    const oaks = newAction("Release the oaks", { contactIds: ["anna", "dale"] });
    expect(actionsFor("dale", [fence, oaks]).map((a) => a.title)).toEqual(["Fence the creek", "Release the oaks"]);
    expect(contactsOf(fence, [dale, zoe]).map((c) => c.id)).toEqual(["dale"]);
  });
});

describe("contact links", () => {
  it("makes phone and website links from what's typed", () => {
    expect(telHref("(541) 555-0100")).toBe("tel:5415550100");
    expect(telHref("+1 541 555 0100")).toBe("tel:+15415550100");
    expect(telHref("call the office")).toBeNull();
    expect(websiteHref("jswcd.org")).toBe("https://jswcd.org");
    expect(websiteHref("http://example.org")).toBe("http://example.org");
    expect(websiteHref("  ")).toBeNull();
  });
});
