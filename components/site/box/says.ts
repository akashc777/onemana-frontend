import type { Area } from "@/lib/areas"

/** What each screen shows, in words: the pictures themselves are hidden from screen readers. */
export const AREA_SAYS: Record<Area, string> = {
  chat: "The team's #design channel agrees the launch page.",
  calls: "Three people in a call in #launch. Maya Chen is talking.",
  docs: "Two people write the Launch sync notes in one doc.",
  projects: "The Q4 launch board, at QA and Done.",
  calendar: "The team's week, Monday to Thursday.",
  tables: "The launch budget: what each line costs, with its total worked out.",
  agents: "The record of what an agent tried, and where it was refused.",
}
