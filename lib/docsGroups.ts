import { AREA, type AreaHue } from "./areas";

// The docs' groups: their order, their mark and their colour, for the docs
// index, every guide's sidebar and a guide's share card alike.
//
// A group named after a part of OneCamp (Chat, Calls, Projects, Tables...)
// wears that area's hue (lib/areas.ts), as a blog topic does; a group that is
// no area (getting started, admin, deployment) is neutral ink (design v3.1).
// The CMS holds only the group's name, so a group this table does not know
// still gets a mark: an icon its name suggests, else its initial, in ink.

/** The icons a group can draw, by name (components/ui/icons.tsx). Kept as
 *  strings so lib/ never imports a component. */
export type DocsGroupIcon =
  | "bolt" | "chat" | "video" | "board" | "task" | "chart" | "calendar" | "table" | "agent" | "shield" | "server" | "sliders";

export interface DocsGroupStyle {
  /** The group's icon, or null for one the table cannot name (its initial is drawn). */
  icon: DocsGroupIcon | null;
  hue: AreaHue | "ink";
}

/** The groups, in the order the index and the sidebar list them. */
export const DOCS_GROUPS: readonly { name: string; icon: DocsGroupIcon; hue: AreaHue | "ink" }[] = [
  { name: "Getting started", icon: "bolt", hue: "ink" },
  { name: "Chat", icon: "chat", hue: AREA.chat.hue },
  { name: "Calls", icon: "video", hue: AREA.calls.hue },
  { name: "Docs and boards", icon: "board", hue: AREA.docs.hue },
  { name: "Projects", icon: "task", hue: AREA.projects.hue },
  { name: "Planning and reports", icon: "chart", hue: AREA.projects.hue },
  { name: "Calendar", icon: "calendar", hue: AREA.calendar.hue },
  { name: "Tables", icon: "table", hue: AREA.tables.hue },
  { name: "AI", icon: "agent", hue: AREA.agents.hue },
  { name: "Admin and security", icon: "shield", hue: "ink" },
  { name: "Deployment", icon: "server", hue: "ink" },
];

const key = (name: string) => name.trim().toLowerCase().replace(/\s*&\s*/g, " and ").replace(/\s+/g, " ");

const BY_KEY = new Map(DOCS_GROUPS.map((g, i) => [key(g.name), { ...g, rank: i }]));

/** Where a group sits in the list: its place in the table, or after every group the table knows. */
export function docsGroupRank(category: string): number {
  return BY_KEY.get(key(category))?.rank ?? DOCS_GROUPS.length;
}

/** A group's icon and hue, however the CMS spells it. */
export function docsGroupStyle(category: string): DocsGroupStyle {
  const known = BY_KEY.get(key(category));
  if (known) return { icon: known.icon, hue: known.hue };
  const name = key(category);
  if (/deploy|server|host|install/.test(name)) return { icon: "server", hue: "ink" };
  if (/setup|flow|use|using|feature/.test(name)) return { icon: "sliders", hue: "ink" };
  return { icon: null, hue: "ink" };
}
