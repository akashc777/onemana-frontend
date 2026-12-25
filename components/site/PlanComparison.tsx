import Link from "next/link";
import type { ReactNode } from "react";
import { TablePrice } from "@/components/site/CloudPicker";
import { MoneyText } from "@/components/site/MoneyText";
import { Section } from "@/components/ui/Section";
import { Arrow } from "@/components/ui/v3";
import { cloudLive } from "@/lib/cloudPrice";
import type { Pricing } from "@/lib/pricing";
import { PLAN_ROWS, planOptions, type PlanOption, type PlanRowKey } from "@/lib/plans";

/**
 * "Compare the three plans" (site.md P3), on /pricing at #plans, where /buy
 * sends a buyer who wants to compare: Free, the licence and Cloud, on the
 * things that actually differ. From md a table with the licence's column
 * lifted under a 2px brand rule, each plan's header a hue dot, its name and
 * one line, and buttons on the last row (the licence the one primary). On a
 * phone, one card per plan with its rows as a definition list, from the same
 * data, so nothing scrolls sideways. Building from source is one quiet line
 * under both, to /open-source (lib/plans says why it is not a column).
 */
export function PlanComparison({ pricing }: { pricing: Pricing }) {
  const plans = planOptions(pricing);
  return (
    <Section id="plans" labelledBy="plans-heading">
      <h2 id="plans-heading" className="ob-big ob-h2">Same app in all three. Here is what differs.</h2>

      <table className="pb-table mt-12 hidden md:table">
        <thead>
          <tr>
            <td />
            {plans.map((p) => (
              <th key={p.key} scope="col" data-paint={p.key === "lifetime" ? "calendar" : undefined}>
                <span className="ob-mid ob-h4">{p.name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PLAN_ROWS.map((row) => (
            <tr key={row.key}>
              <th scope="row">
                {row.label}
                {row.note && <span className="mt-0.5 block text-small font-normal text-muted-foreground">{row.note}</span>}
              </th>
              {plans.map((p) => (
                <td key={p.key} data-paint={p.key === "lifetime" ? "calendar" : undefined}>{cell(p, row.key, pricing)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-8 grid gap-4 md:hidden">
        {plans.map((p) => (
          <div key={p.key} data-paint={p.key === "lifetime" ? "calendar" : undefined} className={`rounded-2xl p-6 ${p.key === "lifetime" ? "ob-paint" : "bg-card shadow-e1"}`}>
            <h3 className="ob-mid ob-h4">{p.name}</h3>
            <dl className="mt-4 grid grid-cols-[7.5rem_1fr] gap-x-3 gap-y-2 pt-1 text-small">
              {PLAN_ROWS.map((row) => (
                <div key={row.key} className="contents">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="m-0 text-foreground">{cell(p, row.key, pricing)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <p className="mt-6 text-small text-muted-foreground">
        Prefer to build it from source? The server is AGPL-3.0.{" "}
        <Link href="/open-source#run" className="go tap-target">
          Run it from source <Arrow size={14} />
        </Link>
      </p>
    </Section>
  );
}

/**
 * What a row says for a plan. A price is written the cards' way, the
 * reader's money first with the rupee charge (components/site/MoneyText); every
 * other row as lib/plans words it.
 */
function cell(p: PlanOption, key: PlanRowKey, pricing: Pricing): ReactNode {
  if (key !== "price") return p[key];
  if (typeof p.price === "string") return p.price;
  const licence = p.key === "lifetime";
  if (cloudLive(pricing)) return <TablePrice pricing={pricing} {...p.price} licence={licence} />;
  const { lead = "", inr, per } = p.price;
  return (
    <>
      {lead}
      <MoneyText pricing={pricing} inr={inr} per={per} licence={licence} />
    </>
  );
}
