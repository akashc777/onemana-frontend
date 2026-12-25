"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FIELD_HINT, FIELD_LABEL, Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import { Select } from "@/components/ui/Select";
import { About, MoneyText } from "@/components/site/MoneyText";
import { PlanPrice } from "@/components/site/PlanPrice";
import { useDayPricing } from "@/hooks/useDayPricing";
import { useVisitorRegion } from "@/hooks/useVisitorRegion";
import { useNow } from "@/hooks/useCloudPrice";
import {
  MOST_PEOPLE, USUAL_PEOPLE, WAIT_KEEPS, availableLine, besideTools, chargedOf, chargedPaise, joinWait, machineLine, noPriceWords, peopleIn, readLine, stepPeople,
  type CloudChoice, type CloudLive, type CloudPeriod, type CloudPrice, type NoPrice,
  NOT_TAKING,
  THERE_NOW,
} from "@/lib/cloudPrice";
import { FREE_SEATS } from "@/lib/freePlan";
import { ix } from "@/lib/interactive";
import { PLAN } from "@/lib/plans";
import { displayPrice, fmtINRFor, fromUsd, type Pricing } from "@/lib/pricing";

const PERIODS: readonly CloudPeriod[] = ["month", "year"];

/** How many people, where the server stands, and by the month or the year. */
export function CloudControls({ pricing: page, choice, onChange, price, usual }: { pricing: Pricing; choice: CloudChoice; onChange: (c: CloudChoice) => void; price: CloudPrice | null; usual?: boolean }) {
  const id = useId();
  const region = useVisitorRegion();
  // What is being typed; the number follows it as soon as it holds one.
  const [text, setText] = useState(String(choice.people));
  useEffect(() => setText((t) => (peopleIn(t) === choice.people ? t : String(choice.people))), [choice.people]);
  const people = (n: number) => onChange({ ...choice, people: n });
  const step = (way: 1 | -1) => people(stepPeople(choice.people, way));
  const pricing = useDayPricing(page);
  const money = (paise: number) => {
    const p = displayPrice(pricing, chargedPaise(paise, region?.inIndia) / 100, region);
    return `${p.approx ? "≈ " : ""}${p.figure}`;
  };
  const countries = price?.regions ?? [];
  // A country that has just sold out stays in the list, named, so the choice is never lost.
  const gone = choice.region !== "any" && !countries.some((r) => r.code === choice.region);
  const nudge = "inline-flex size-11 shrink-0 items-center justify-center rounded-md text-foreground disabled:opacity-40";
  return (
    <div className="grid content-start gap-5">
      <div>
        <label htmlFor={id} className={FIELD_LABEL}>How many people?</label>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Fewer people" aria-controls={id} disabled={choice.people <= 1} onClick={() => step(-1)} {...ix("icon")} className={nudge}><Icon name="minus" /></button>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              setText(e.target.value);
              const n = peopleIn(e.target.value);
              if (n !== null) people(n);
            }}
            onBlur={() => setText(String(choice.people))}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              step(e.key === "ArrowUp" ? 1 : -1);
            }}
            className="ui-field !h-11 w-24 text-center !text-[20px] font-[620] tabular-nums"
          />
          <button type="button" aria-label="More people" aria-controls={id} disabled={choice.people >= MOST_PEOPLE} onClick={() => step(1)} {...ix("icon")} className={nudge}><Icon name="plus" /></button>
        </div>
        {usual && (
          <div role="group" aria-label="Usual numbers" className="mt-2 flex flex-wrap gap-1">
            {USUAL_PEOPLE.map((n) => (
              <button key={n} type="button" aria-pressed={choice.people === n} onClick={() => people(n)} {...ix("chip")} className="min-h-11 min-w-11 rounded-md bg-muted px-3 text-small tabular-nums text-foreground sm:min-h-8">{n}</button>
            ))}
          </div>
        )}
      </div>
      <Select
        label="Where the server stands"
        value={choice.region}
        onChange={(code) => onChange({ ...choice, region: code || "any" })}
        options={[
          { value: "any", label: "Any country, the best price" },
          ...countries.map((r) => ({ value: r.code, label: `${r.name}, ${money(r.price_paise)}` })),
          ...(gone ? [{ value: choice.region, label: price?.region?.code === choice.region ? price.region.name : `${choice.region.toUpperCase()}, none right now` }] : []),
        ]}
      />
      <div>
        <Segmented
          label="How you pay"
          options={PERIODS}
          value={choice.period}
          onChange={(period) => onChange({ ...choice, period })}
          className="grid text-small"
          itemClass="inline-flex min-h-11 items-center justify-center px-3 font-[510] text-foreground sm:min-h-9"
          option={(p) => (p === "month" ? "Monthly" : "Yearly")}
        />
        <span className={FIELD_HINT}>A year is 12 months for the price of 11.</span>
      </div>
    </div>
  );
}

/** "From" and the least a workspace costs now, for the plan boxes. */
export function CloudFrom({ pricing, live, why, className }: { pricing: Pricing; live: CloudLive; why?: string; className?: string }) {
  const region = useVisitorRegion();
  if (!live.from_paise) return <p className={`m-0 text-body text-foreground ${className ?? ""}`}>{{ paused: NOT_TAKING, none: "No server is available right now." }[pricing.cloud_stock?.team?.state ?? ""] ?? "We can't confirm a price right now."}</p>;
  return (
    <div className={className}>
      <p className="m-0 text-small text-foreground">From</p>
      <PlanPrice pricing={pricing} inr={chargedPaise(live.from_paise, region?.inIndia) / 100} cadence="/mo" why={why} />
    </div>
  );
}

/** A price in the plan table while Cloud's is live: in India the sum with GST, as the plan boxes give it, and it says so. */
export function TablePrice({ pricing, inr, lead, per = "", beforeGst, licence }: { pricing: Pricing; inr: number; lead?: string; per?: string; beforeGst?: boolean; licence?: boolean }) {
  const inIndia = useVisitorRegion()?.inIndia;
  return (
    <>
      {lead}
      <MoneyText pricing={pricing} inr={beforeGst ? chargedPaise(inr * 100, inIndia) / 100 : inr} per={inIndia ? `${per}, GST included` : per} licence={licence} />
    </>
  );
}

/** A price at the end of a row: the reader's own money, and under it the rupee charge with what else the row says. */
export function RowPrice({ pricing: page, paise, per, note }: { pricing: Pricing; paise: number; per?: string; note?: string }) {
  const region = useVisitorRegion();
  const pricing = useDayPricing(page);
  const p = displayPrice(pricing, chargedPaise(paise, region?.inIndia) / 100, region);
  const under = [[p.charge && `Charged as ${p.charge}`, per].filter(Boolean).join(" "), note].filter(Boolean).join(", ");
  return (
    <span className="text-right tabular-nums">
      <span className="block text-body font-[560] text-foreground">{p.approx && <About />}{p.figure}</span>
      {under && <span className="block text-small text-muted-foreground">{under}</span>}
    </span>
  );
}

/**
 * The live price, in the plan boxes' own block (PlanPrice), so a reader meets
 * one order everywhere: abroad their money with the rupee charge under it, in
 * India the rupees with GST, and there the sum before GST too. Then the
 * server it buys and when its price was read.
 */
export function LivePrice({ pricing, price, asking, people, why, customer }: { pricing: Pricing; price: CloudPrice; asking: boolean; people: number; why?: string; customer?: boolean }) {
  const region = useVisitorRegion();
  const now = useNow();
  const inIndia = region?.inIndia;
  const before = price.price_paise ?? 0;
  const charged = chargedOf(price, inIndia);
  return (
    <div aria-busy={asking || undefined} className="min-w-0">
      <div className={asking ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <PlanPrice pricing={pricing} inr={charged / 100} cadence={price.period === "year" ? "/yr" : "/mo"} perPerson={chargedPaise(price.per_person_paise, inIndia) / 100} why={why} live />
        {inIndia && (
          <p className="m-0 mt-0.5 text-small tabular-nums text-muted-foreground">
            {fmtINRFor(before / 100, region)} before GST, {fmtINRFor((charged - before) / 100, region)} GST
          </p>
        )}
      </div>
      <p className="mt-4 min-h-5 text-body font-[560] text-foreground">{availableLine(price, customer)}</p>
      <p className="mt-1 text-small text-muted-foreground">
        {machineLine(price)} {price.size && `This size carries up to ${price.size.people_to} people. `}
        {asking ? `Checking the price for ${people.toLocaleString("en-US")}…` : readLine(price.read_at, now)}
      </p>
    </div>
  );
}

/** Where a link elsewhere on the page finds the wait list. */
export const WAIT_LIST = "cloud-wait";

/** No price: why, the countries that do have a server, and the wait list. `customer`: on the account page, where they have a licence and a running workspace already. `email`: the address the wait list starts from, when it is known: it follows that one until the reader types another. */
export function NoPriceNow({ pricing, price, choice, onChange, onAgain, customer, email: known = "" }: { pricing: Pricing; price: CloudPrice; choice: CloudChoice; onChange: (c: CloudChoice) => void; onAgain: () => void; customer?: boolean; email?: string }) {
  const [typed, setEmail] = useState<string | null>(null);
  const email = typed ?? known;
  const [sent, setSent] = useState<"" | "sending" | "yes" | "there">("");
  const [wrong, setWrong] = useState("");
  const words = noPriceWords(price.reason as NoPrice, choice, price.region?.code === "any" ? undefined : price.region?.name, customer);
  const others = price.regions.filter((r) => r.code !== choice.region);
  return (
    <div aria-live="polite" className="min-w-0">
      <p className="text-body-lg font-[620] text-foreground">{words.title}</p>
      {words.until && <p className="mt-1 text-body text-foreground">{words.until}</p>}
      {others.length > 0 && <p className="mt-3 text-small text-foreground">Available now in:</p>}
      {others.length > 0 && (
        <ul className="mt-1 grid gap-1">
          {others.map((r) => (
            <li key={r.code}>
              <button type="button" onClick={() => onChange({ ...choice, region: r.code })} {...ix("row")} className="-mx-3 flex min-h-11 w-[calc(100%+24px)] items-center justify-between gap-4 rounded-md px-3 text-left text-body text-foreground">
                <span className="link">{r.name}</span>
                <RowPrice pricing={pricing} paise={r.price_paise} per={price.period === "year" ? "a year" : "a month"} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-small text-muted-foreground">
        {words.text}
        {!customer && (price.reason === "out_of_stock" || price.reason === "paused") && <> Don&apos;t want to wait? Run OneCamp on a server you have: <a href={PLAN.licence.href} className="link">buy the licence</a>.</>}
      </p>
      {price.reason === "too_many_people" ? (
        <a href="mailto:support@onemana.dev" className="link mt-3 inline-flex min-h-11 items-center">support@onemana.dev</a>
      ) : price.reason === "paused" ? null : sent === "yes" ? (
        <p id={WAIT_LIST} role="status" className="mt-3 scroll-mt-24 text-small text-foreground">Thank you. {WAIT_KEEPS}</p>
      ) : (
        <form
          id={WAIT_LIST}
          noValidate
          className="mt-3 grid scroll-mt-24 gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (sent === "sending") return;
            if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setWrong("That does not look like an email address.");
            setWrong("");
            setSent("sending");
            const words = await joinWait(email.trim(), choice);
            if (words === THERE_NOW) {
              setSent("there");
              return onAgain();
            }
            setWrong(words);
            setSent(words ? "" : "yes");
          }}
        >
          <div>
            <Field label="Your email" error={wrong ? { id: "cloud-wait-error", text: wrong } : null}>
              <input type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setWrong(""); }} aria-invalid={wrong ? true : undefined} aria-describedby={wrong ? "cloud-wait-error cloud-wait-keeps" : "cloud-wait-keeps"} className="ui-field w-full" />
            </Field>
            {/* Always there, beside an error too: it says what the address is kept for. */}
            <span id="cloud-wait-keeps" className={FIELD_HINT}>{WAIT_KEEPS}</span>
          </div>
          <Button type="submit" disabled={sent === "sending"} className="justify-self-start max-sm:w-full">Tell me when there is one</Button>
          {sent === "there" && <p role="status" className="m-0 text-small text-foreground">{THERE_NOW}</p>}
        </form>
      )}
    </div>
  );
}

/**
 * The free plan for a team it fits, and for a larger one the tools Cloud
 * replaces, in the reader's money, naming the one that alone costs less.
 * A team that is both reads both.
 */
export function CloudBeside({ pricing: page, price, people }: { pricing: Pricing; price: CloudPrice | null; people: number }) {
  const region = useVisitorRegion();
  const pricing = useDayPricing(page);
  const month = price?.price_paise && price.people === people ? price.price_paise / price.months : 0;
  const b = besideTools(people, month, pricing.usd_rate);
  const ours = displayPrice(pricing, month / 100, region);
  return (
    <>
      {people <= FREE_SEATS && (
        <p className="m-0 text-small text-foreground">
          {people} {people === 1 ? "person" : "people"}? OneCamp is free on your own server, for up to {FREE_SEATS}. <a href="/free" className="link">Get the free plan</a>
        </p>
      )}
      {b && (
        <p className="m-0 text-small text-foreground">
          Billed yearly at list price, Slack Pro and Notion Plus together cost {fromUsd(pricing, b.both, region)} a month for {people.toLocaleString("en-US")} people. Cloud is {ours.approx && "about "}{ours.figure}{region?.inIndia && ", all before GST"}.
          {b.less && ` One of them alone costs less: ${b.less.name} is ${fromUsd(pricing, b.less.usd, region)}.`}
        </p>
      )}
    </>
  );
}
