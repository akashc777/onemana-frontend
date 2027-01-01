import type { Audience } from "@/lib/audiences";

/**
 * Sentences of the /for and /alternatives pages held against OneCamp's code on
 * 2 January 2027 and found to say more, or less, than it does, each with what
 * is said instead ("" takes a line out of a list). As listed, as said; a row in
 * components/site/audienceView.test.tsx holds that every listed one still
 * stands in its page. When the page's own list is changed, its pair goes.
 */
const LOGGED = "every change is written down before it happens";

export const TRUE_WORDS: Record<string, readonly (readonly [listed: string, said: string])[]> = {
  compliance: [
    ["every action is written down before it runs", LOGGED],
    ["a tamper-evident log of every action", "a tamper-evident log of what agents do"],
    [
      "Every agent action is logged first, in a hash-chained log that shows if anything was changed. If it cannot be logged, it does not run.",
      "Every change an agent makes is written down first. If it cannot be written down, it does not happen.",
    ],
    ["Written down before it runs", "Written down before it happens"],
    [
      "Personal data is redacted before anything leaves.",
      "A setting takes email addresses, phone numbers and card numbers out before anything goes to a cloud model.",
    ],
    [
      "Self-host it, run models locally and turn on local-only mode.",
      "Self-host it, run models locally, turn on local-only mode and leave outside assistants off, as they are at first.",
    ],
    [
      "LDAP and SCIM come with a licence, so people and their agents leave when they leave.",
      "LDAP and SCIM come with a licence. With SCIM, people and their agents lose access as soon as your directory removes them.",
    ],
  ],
  agencies: [
    ["No. A guest link opens one channel.", "No. Once an admin turns guest access on, a guest link opens one channel."],
    [
      "with guest channels, forms and booking links included.",
      "with guest channels, forms and booking links included. An admin turns guest access on first.",
    ],
  ],
  slack: [
    ["every action is logged before it runs", LOGGED],
    [
      "Share one channel with a client or partner from a link, with no account, and they see nothing else.",
      "Once an admin turns guest access on, share one channel with a client or partner from a link, with no account, and they see nothing else.",
    ],
    // OneCamp has these now: Threads and following one, @channel, @here and @everyone, teams mentioned as one, keyword
    // alerts, several reactions each, pins, custom emoji, link previews, and search by channel, person and date.
    ["A Threads view, and following a thread to hear about new replies.", ""],
    ["Mentions for a whole channel at once: @channel, @here and @everyone.", ""],
    ["User groups you can mention as one, and alerts for keywords you choose.", ""],
    ["More than one reaction from each person, pinned messages, custom emoji and link previews.", ""],
    ["Search you can narrow by channel, person and date.", ""],
  ],
  basecamp: [
    ["No. A client link opens one project", "No. Once an admin turns guest access on, a client link opens one project"],
  ],
  notion: [
    ["pictures, files and comments, and a database inside a page as a table.", "pictures, files and the comments on the page, and a database inside a page as a table."],
    ["Task databases come across as projects, each row a task", "Pick a task database to bring it as a project, each row a task"],
    ["formulas, rollups and relations stay in Notion.", "formulas, rollups, relations and the comments on a single line stay in Notion. Your other databases come as tables."],
    ["and each task database a project.", "and the task database you pick a project."],
    ["Offline pages in its Mac,", "Pages you can edit offline in its Mac,"],
  ],
  clickup: [
    ["with a client from a link, and take", "with a client from a link once an admin turns guest access on, and take"],
    [
      "brings spaces and lists across as projects, with tasks, statuses, assignees, comments and custom fields.",
      "brings each space across as a team and each list as a project, with tasks, subtasks, assignees, dates, dependencies, comments and custom fields. You match each status to one of OneCamp's. Checklists, Docs, logged time and formula fields stay in ClickUp.",
    ],
    ["and invoices you save, send and mark paid.", "and invoices you save, print and mark sent or paid."],
    ["Mind maps, workload in story points, and dashboards you build widget by widget.", "Workload in story points."],
    ["and pick the spaces to bring.", "and pick the workspace to bring."],
  ],
  asana: [
    ["as a board or a timeline. No account needed.", "as a board or a timeline, once an admin turns guest access on. No account needed."],
    [
      "with their tasks, subtasks, sections as statuses, assignees, dates, comments and custom fields.",
      "with their tasks, subtasks, assignees, dates, dependencies, comments, files and custom fields. You match each section to one of OneCamp's statuses. Formula fields stay in Asana.",
    ],
    ["Portfolios with custom fields, and charts you design, for reporting", "Portfolios with custom fields, for reporting"],
    ["A large library of rules, integrations and approval flows.", "A larger library of rules and integrations."],
    ["and pick the projects to bring.", "and pick the workspace to bring."],
  ],
  monday: [
    [
      "with items, subitems, statuses, people, dates and updates, and your other columns as custom fields.",
      "with items, subitems, statuses, people, dates, files and updates, and text, number, date, people, link and dropdown columns as custom fields. Formulas, connected boards, dependencies and a subitem's updates stay in monday.com.",
    ],
    ["Many column types and board layouts to model almost any process.", ""],
    ["A large automation and integration library, and dashboards you build from widgets.", "A larger automation and integration library."],
    ["and pick the boards to bring.", "and pick the workspace to bring."],
  ],
};

/** A page with its true words. */
export function trueWords(a: Audience): Audience {
  const pairs = TRUE_WORDS[a.slug];
  if (!pairs) return a;
  return JSON.parse(JSON.stringify(a), (_, v: unknown) =>
    typeof v === "string"
      ? pairs.reduce((s, [listed, said]) => s.replace(listed, said), v)
      : Array.isArray(v)
        ? v.filter((x) => x !== "")
        : v,
  ) as Audience;
}
