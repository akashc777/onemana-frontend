import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocsGroupDot, DocsGroupTile, docsGroupHue } from "@/components/docs/DocsGroupMark";
import { ICON_NAMES } from "@/components/ui/icons";
import { AREA } from "@/lib/areas";
import { DOCS_GROUPS, docsGroupRank, docsGroupStyle } from "@/lib/docsGroups";

/**
 * A group of guides named after a part of OneCamp wears that area's hue, on
 * the docs index, in the sidebar and on a guide's card alike; a group that is
 * no area is neutral ink (design v3.1).
 */
describe("a docs group's colour", () => {
  it("is its area's hue for a group about one, however the CMS spells it", () => {
    expect(docsGroupHue("Chat")).toBe(AREA.chat.hue);
    expect(docsGroupHue(" chat ")).toBe(AREA.chat.hue);
    expect(docsGroupHue("Calls")).toBe(AREA.calls.hue);
    expect(docsGroupHue("Tables")).toBe(AREA.tables.hue);
    expect(docsGroupHue("Calendar")).toBe(AREA.calendar.hue);
    expect(docsGroupHue("Projects")).toBe(AREA.projects.hue);
    expect(docsGroupHue("AI")).toBe("agent");
  });

  it("is neutral ink for a group that is no area, and for one it doesn't know", () => {
    for (const name of ["Deployment", " deployment ", "Getting started", "Admin and security", "Admin & security", "Setup flow", "Billing"]) {
      expect(docsGroupHue(name)).toBe("ink");
    }
    for (const html of [renderToString(<DocsGroupTile category="Deployment" />), renderToString(<DocsGroupDot category="Deployment" />), renderToString(<DocsGroupTile category="Setup flow" />)]) {
      expect(html).not.toMatch(/hue-(sky|moss|sun|lake|dusk|berry)/);
    }
    expect(renderToString(<DocsGroupDot category="Deployment" />)).toContain("bg-ink-4");
  });

  it("is what the index tile and the sidebar dot both draw", () => {
    expect(renderToString(<DocsGroupTile category="Chat" />)).toMatch(/hue-sky/);
    expect(renderToString(<DocsGroupDot category="Chat" />)).toMatch(/hue-sky/);
    expect(renderToString(<DocsGroupDot category="AI" />)).toContain("bg-agent");
  });

  it("gives a group it has no glyph for its initial instead", () => {
    const html = renderToString(<DocsGroupTile category="Billing" />);
    expect(html).toContain(">B<");
  });

  it("draws only icons the site's set has", () => {
    for (const g of DOCS_GROUPS) expect(ICON_NAMES).toContain(g.icon);
    for (const name of ["Setup flow", "Hosting"]) expect(ICON_NAMES).toContain(docsGroupStyle(name).icon);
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
