import type { Area } from "@/lib/areas"

/** The areas the wall shows. Agents have the night section to themselves. */
export type BoxArea = Exclude<Area, "agents">

/** Each area's features, as links to where each is explained. Every one has shipped. */
export type BoxFeature = { name: string; href: string };

export const BOX_AREAS: { area: BoxArea; features: BoxFeature[] }[] = [
  {
    area: "chat",
    features: [
      { name: "Polls", href: "/docs/polls" },
      { name: "Guests in a channel", href: "/docs/channel-guests" },
      { name: "Slack bridge", href: "/docs/slack-bridge" },
    ],
  },
  {
    area: "calls",
    features: [
      { name: "Calls beside the chat", href: "/docs/side-by-side" },
      { name: "Voice, video and screen clips", href: "/docs/clips" },
    ],
  },
  {
    area: "docs",
    features: [
      { name: "Pages, comments and versions", href: "/changelog/2026-10-17-docs-with-room-for-the-whole-team" },
      { name: "Toggles, tables and equations", href: "/blog/docs-on-the-demo-now-toggles-tables-equations-find-and-replace" },
    ],
  },
  {
    area: "projects",
    features: [
      { name: "Goals", href: "/docs/goals" },
      { name: "Time and invoices", href: "/docs/time-tracking" },
      { name: "Intake forms", href: "/docs/intake-forms" },
      { name: "Templates", href: "/docs/project-templates" },
      { name: "Reports", href: "/docs/reports" },
    ],
  },
  {
    area: "calendar",
    features: [
      { name: "Booking pages", href: "/docs/booking-pages" },
      { name: "Focus time", href: "/docs/pause-notifications" },
    ],
  },
  {
    area: "tables",
    features: [
      { name: "Formulas", href: "/docs/formulas" },
      { name: "Linked tables and rollups", href: "/docs/linked-tables" },
    ],
  },
];

/** What belongs to no one area: how a team arrives, and where it works from. Named as the sentence under the panels says them. */
export const BOX_ALSO: BoxFeature[] = [
  { name: "imports from Asana, monday.com and ClickUp", href: "/docs/import-from-other-tools" },
  { name: "the desktop app for Windows, macOS and Linux", href: "/docs/desktop-app" },
];

/** Every feature the box names, in order. */
export const BOX: BoxFeature[] = [...BOX_AREAS.flatMap((a) => a.features), ...BOX_ALSO];
