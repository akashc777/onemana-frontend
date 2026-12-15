import type { Area } from "@/lib/areas"

/** The areas the wall shows. Agents have the night section to themselves. */
export type BoxArea = Exclude<Area, "agents">

/** A feature, as the link to where it is explained. Every one has shipped. */
export type BoxFeature = { name: string; href: string };

/** Each area's features: one or two to open, and what else is there, in words. */
export const BOX_AREAS: { area: BoxArea; features: BoxFeature[]; also?: string }[] = [
  {
    area: "chat",
    features: [
      { name: "Polls", href: "/docs/polls" },
      { name: "Slack bridge", href: "/docs/slack-bridge" },
    ],
    also: "Guests in a channel",
  },
  { area: "calls", features: [{ name: "Voice and video clips", href: "/docs/clips" }] },
  { area: "docs", features: [{ name: "Comments, versions", href: "/changelog/2026-10-17-docs-with-room-for-the-whole-team" }] },
  {
    area: "projects",
    features: [
      { name: "Goals", href: "/docs/goals" },
      { name: "Time and invoices", href: "/docs/time-tracking" },
    ],
    also: "Intake forms, templates, reports",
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
      { name: "Linked tables", href: "/docs/linked-tables" },
    ],
  },
];

/** What belongs to no one area: how a team arrives, and where it works from. Named as the sentence beside the tiles says them. */
export const BOX_ALSO: BoxFeature[] = [
  { name: "imports from Asana, monday.com and ClickUp", href: "/docs/import-from-other-tools" },
  { name: "the desktop app for Windows, macOS and Linux", href: "/docs/desktop-app" },
];
