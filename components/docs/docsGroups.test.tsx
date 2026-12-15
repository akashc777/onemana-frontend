import { describe, expect, it } from "vitest";
import { docsPaint } from "@/components/site/objects/parts";
import { DOCS_GROUPS, docsGroupRank } from "@/lib/docsGroups";

/**
 * A group of guides named after a part of OneCamp wears that drawer's paint,
 * on the docs index and on a guide's tab alike; getting started wears the
 * cable's orange, and any other group the dark plate.
 */
describe("a docs group's paint", () => {
  it("is its area's for a group about one, however the CMS spells it", () => {
    expect(docsPaint("Chat")).toBe("chat");
    expect(docsPaint(" chat ")).toBe("chat");
    expect(docsPaint("Calls")).toBe("calls");
    expect(docsPaint("Tables")).toBe("tables");
    expect(docsPaint("Calendar")).toBe("calendar");
    expect(docsPaint("Projects")).toBe("projects");
    expect(docsPaint("AI")).toBe("agents");
  });

  it("is orange to start with, and the plate for a group that is no area", () => {
    expect(docsPaint("Getting started")).toBe("orange");
    for (const name of ["Deployment", "Admin and security", "Admin & security", "Setup flow", "Billing"]) expect(docsPaint(name)).toBe("plate");
  });
});

describe("the docs groups' order", () => {
  it("starts with getting started, ends with deployment, and puts unknown groups after them all", () => {
    expect(docsGroupRank("Getting started")).toBe(0);
    expect(docsGroupRank("Deployment")).toBe(DOCS_GROUPS.length - 1);
    expect(docsGroupRank("Setup flow")).toBe(DOCS_GROUPS.length);
    expect(docsGroupRank("Admin & security")).toBe(docsGroupRank("Admin and security"));
  });
});
