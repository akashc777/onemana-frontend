import Link from "next/link";
import { ProductName } from "@/components/site/ProductName";
import type { ReactNode } from "react";
import { type Pricing } from "@/lib/pricing";
import { PRICES_CHECKED, SEAT_COSTS, SEAT_COST_SOURCES, SERVER_USD_PER_MONTH, stackYearUsd, teamCost } from "@/lib/teamCost";
import { StackBasis, StackCost } from "@/components/site/RegionalMoney";
import { MoneyText } from "@/components/site/MoneyText";
import { SavingChip } from "@/components/site/SavingChip";

/**
 * Facts in rows, four products in columns: the proof that stands in for the
 * customer logos OneCamp does not have yet. OneCamp's answers are raised on the
 * licence's tint, as in the plan table (planHues.ts): its column from sm
 * (RAISED_COLUMN) and its line in each card on a phone (RAISED_ROW), so the
 * eye reads them first; nothing else is tinted.
 *
 * It includes a row OneCamp loses (ready-made integrations), on purpose: a
 * table where one column wins everything is an advert, and readers discount it
 * the way they discount adverts. Claims about the others are structural (what
 * exists, how you pay) and come from their own pages, linked under the table.
 * The figures are worked out, never typed: OneCamp's from the live pricing,
 * the per-seat stack from its list prices. The price row compares the two,
 * so both are in one currency: the reader's own outside India (OneCamp's
 * with its rupee charge in brackets) and rupees in India (MoneyText and
 * RegionalMoney's StackCost). It read "₹24,999 once" beside "About $8,300",
 * and a dollar reader saw the bigger number on our side. The moss chip under
 * OneCamp's figure is the calculator's own multiple, from the same figures.
 *
 * OneCamp's tinted column keeps 16 px inside its edges, and the column after
 * it starts 16 px past the tint, as every column starts 16 px after the one
 * before: it used to start on the tint's edge, its words touching it.
 */
// The stack is what a buyer stops paying for (lib/teamCost SEAT_COSTS): Zoom
// left it on 16 Oct 2026, with Zoom's place in /compare's cancels list.
const COLUMNS = ["OneCamp", "Slack + Notion", "Mattermost", "Huly"] as const;

type Row = { label: string; cells: [ReactNode, ReactNode, ReactNode, ReactNode]; loses?: boolean };

function rows(p: Pricing): Row[] {
  const stack = stackYearUsd(40, false);
  const { multiple } = teamCost(40, false, p.lifetime_usd, SERVER_USD_PER_MONTH, SEAT_COSTS);
  return [
    { label: "Runs on your own server", cells: ["Yes", "No, their cloud", "Yes", "Yes"] },
    { label: "Source code you can read", cells: ["Yes, AGPL-3.0", "No", "Yes, open core", "Yes"] },
    {
      label: "40 people, first year",
      cells: [
        <>
          <MoneyText pricing={p} inr={p.lifetime_inr} per=" once" licence />, plus your server
          <SavingChip multiple={multiple} className="mt-2" />
        </>,
        stack > 0 ? <StackCost pricing={p} usd={stack} /> : "Per seat, per tool",
        "Free Team edition; paid editions quoted by sales",
        "Free to self-host (EPL-2.0, community-maintained fork)",
      ],
    },
    {
      label: "What limits an AI agent",
      cells: [
        "The asking person's own permissions, checked on every call",
        "Each tool's own AI, in its own cloud",
        "Deployment settings; bring your own model",
        "AI listed as to be decided",
      ],
    },
    {
      label: "Record of what agents did",
      cells: ["Every agent run, with what it did and what it was refused, in a hash-chained log", "Audit logs on top-tier plans", "Audit logs on Enterprise editions", "Not published"],
    },
    { label: "Guests in a channel", cells: ["Yes", "Yes, on paid plans", "Yes, on Professional and up", "Not published"] },
    // Slack Pro includes huddles: audio and video, with screen sharing (slack.com/pricing, read 16 Oct 2026).
    { label: "Video calls", cells: ["Yes, on your server", "Yes, in Slack huddles", "Yes; group calls on paid editions", "Yes"] },
    {
      label: "Ready-made integrations",
      cells: ["A few: Slack, Gmail, Google Calendar, MCP, webhooks", "Thousands", "A plugin marketplace", "GitHub sync and a few more"],
      loses: true,
    },
  ];
}

export function HomeComparison({ pricing }: { pricing: Pricing }) {
  // The two rivals' pages are the same sources /compare cites (lib/compare.ts).
  const sources = [
    ...SEAT_COST_SOURCES,
    { name: "Mattermost", href: "https://mattermost.com/pricing/" },
    { name: "Huly", href: "https://huly.io/pricing" },
  ];
  const all = rows(pricing);
  return (
    <div className="hm-vs" data-area="projects">
      {/* On a phone these choose the one rival beside OneCamp (home.css, :has); wider, all three stand. */}
      <fieldset className="hm-rivals">
        <legend className="sr-only">Compare OneCamp with</legend>
        {COLUMNS.slice(1).map((c, i) => (
          <label key={c}>
            <input type="radio" name="rival" value={i + 1} defaultChecked={i === 0} className="sr-only" />
            {c}
          </label>
        ))}
      </fieldset>
      <table>
        <caption className="sr-only">OneCamp compared with Slack and Notion together, Mattermost and Huly</caption>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Fact</span></th>
            {COLUMNS.map((c, i) => (
              <th key={c} scope="col" data-col={i}>{i === 0 ? c : <ProductName name={c} />}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {all.map((r) => (
            <tr key={r.label} data-loses={r.loses ? "" : undefined}>
              <th scope="row">{r.label}</th>
              {r.cells.map((cell, i) => (
                <td key={i} data-col={i}>
                  {r.loses && i === 0 && (
                    <b className="hm-lose">
                      We lose this one, and say so.
                    </b>
                  )}
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-caption text-muted-foreground">
        From each product&apos;s own pages, checked {PRICES_CHECKED}:{" "}
        {sources.map((s, i) => (
          <span key={s.name}>
            <a href={s.href} target="_blank" rel="noreferrer" className="underline decoration-border-strong underline-offset-4 hover:text-foreground">
              {s.name}
            </a>
            {i < sources.length - 1 ? ", " : ""}
          </span>
        ))}
        . The stack is Slack Pro and Notion Plus <StackBasis />.{" "}
        <Link href="/compare" className="link">
          The longer comparison
        </Link>
      </p>
    </div>
  );
}
