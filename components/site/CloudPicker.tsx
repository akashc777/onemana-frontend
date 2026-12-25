"use client";

import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FIELD_HINT, FIELD_LABEL, Field } from "@/components/ui/Field";
import { Icon } from "@/components/ui/icons";
import { Segmented } from "@/components/ui/Segmented";
import { Select } from "@/components/ui/Select";
import { useDayPricing } from "@/hooks/useDayPricing";
import { useVisitorRegion } from "@/hooks/useVisitorRegion";
import { useNow } from "@/hooks/useCloudPrice";
import {
  MOST_PEOPLE, USUAL_PEOPLE, besideTools, joinWait, machineLine, noPriceWords, peopleIn, readLine, stepPeople,
  type CloudChoice, type CloudPeriod, type CloudPrice, type NoPrice,
} from "@/lib/cloudPrice";
import { FREE_SEATS } from "@/lib/freePlan";
import { ix } from "@/lib/interactive";
import { displayPrice, fmtINRFor, fmtUSD, type Pricing } from "@/lib/pricing";

const PERIODS: readonly CloudPeriod[] = ["month", "year"];

/** How many people, where the server stands, and by the month or the year. */
export function CloudControls({ choice, onChange, price, usual }: { choice: CloudChoice; onChange: (c: CloudChoice) => void; price: CloudPrice | null; usual?: boolean }) {
  const id = useId();
  const region = useVisitorRegion();
  // What is being typed; the number follows it as soon as it holds one.
  const [text, setText] = useState(String(choice.people));
  useEffect(() => setText((t) => (peopleIn(t) === choice.people ? t : String(choice.people))), [choice.people]);
  const people = (n: number) => onChange({ ...choice, people: n });
  const step = (way: 1 | -1) => people(stepPeople(choice.people, way));
  const inr = (paise: number) => fmtINRFor(paise / 100, region);
  const countries = price?.regions ?? [];
  // A country that has just sold out stays in the list, named, so the choice is never lost.
  const gone = choice.region !== "any" && !countries.some((r) => r.code === choice.region);
  const nudge = "inline-flex size-11 shrink-0 items-center justify-center rounded-md text-foreground disabled:opacity-40";
  return (
    <div className="grid gap-5">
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
              <button key={n} type="button" aria-pressed={choice.people === n} onClick={() => people(n)} {...ix("chip")} className="min-h-11 min-w-11 rounded-md px-3 text-small tabular-nums text-foreground sm:min-h-8">{n}</button>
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
          ...countries.map((r) => ({ value: r.code, label: `${r.name}, ${inr(r.price_paise)}` })),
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

/**
 * The live price: the rupees, which are the charge, with the reader's own
 * money beside them as an estimate; what is said of tax; one person's share;
 * the server it buys and when its price was read.
 */
export function LivePrice({ pricing: page, price, asking, people }: { pricing: Pricing; price: CloudPrice; asking: boolean; people: number }) {
  const region = useVisitorRegion();
  const pricing = useDayPricing(page);
  const now = useNow();
  const inr = (price.price_paise ?? 0) / 100;
  const shown = displayPrice(pricing, inr, region);
  const each = displayPrice(pricing, price.per_person_paise / 100, region, { cents: true });
  const withGst = price.price_with_gst_paise ? fmtINRFor(price.price_with_gst_paise / 100, region) : "";
  return (
    <div aria-busy={asking || undefined} className="min-w-0">
      <div aria-live="polite" className={asking ? "opacity-60 transition-opacity" : "transition-opacity"}>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-price tabular-nums text-foreground">{fmtINRFor(inr, region)}</span>
          <span className="text-body font-[510] text-foreground">{price.period === "year" ? "a year" : "a month"}</span>
        </p>
        <p className="mt-1 min-h-5 text-small text-foreground">
          {shown.approx && `About ${shown.figure}. `}
          {region?.inIndia ? `Before GST.${withGst ? ` ${withGst} with 18% GST.` : ""}` : "Charged in rupees, no tax added at checkout."}
        </p>
        <p className="mt-0.5 min-h-5 text-small tabular-nums text-muted-foreground">
          {fmtINRFor(price.per_person_paise / 100, region)}{each.approx && ` (about ${each.figure})`} a month for each of {people.toLocaleString("en-US")} {people === 1 ? "person" : "people"}
        </p>
      </div>
      <p className="mt-4 min-h-5 text-body font-[560] text-foreground">{machineLine(price)}</p>
      <p className="mt-1 text-small text-muted-foreground">
        {price.size && `This size carries up to ${price.size.people_to} people. `}
        {asking ? `Checking the price for ${people.toLocaleString("en-US")}…` : readLine(price.read_at, now)}
      </p>
    </div>
  );
}

/** No price: why, the countries that do have a server, and the wait list. */
export function NoPriceNow({ price, choice, onChange }: { price: CloudPrice; choice: CloudChoice; onChange: (c: CloudChoice) => void }) {
  const region = useVisitorRegion();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<"" | "sending" | "yes" | "no">("");
  const words = noPriceWords(price.reason as NoPrice, choice, price.region?.name);
  const others = price.regions.filter((r) => r.code !== choice.region);
  return (
    <div aria-live="polite" className="min-w-0">
      <p className="text-body-lg font-[620] text-foreground">{words.title}</p>
      {others.length > 0 && (
        <ul className="mt-3 grid gap-1">
          {others.map((r) => (
            <li key={r.code}>
              <button type="button" onClick={() => onChange({ ...choice, region: r.code })} {...ix("row")} className="flex min-h-11 w-full items-center justify-between gap-4 rounded-md px-3 text-left text-body text-foreground">
                <span>{r.name}</span>
                <span className="tabular-nums">{fmtINRFor(r.price_paise / 100, region)} {choice.period === "year" ? "a year" : "a month"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-small text-muted-foreground">{words.text}</p>
      {price.reason === "too_many_people" ? (
        <a href="mailto:support@onemana.dev" className="link mt-3 inline-flex min-h-11 items-center">support@onemana.dev</a>
      ) : sent === "yes" ? (
        <p role="status" className="mt-3 text-small text-foreground">Thank you. We write when there is a server.</p>
      ) : (
        <div className="mt-3 grid gap-3">
          <Field label="Your email" error={sent === "no" ? { id: "cloud-wait-error", text: "That did not go through. Please check the address and try again." } : null}>
            <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="ui-field w-full" />
          </Field>
          <Button
            type="button"
            disabled={sent === "sending"}
            onClick={async () => {
              if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setSent("no");
              setSent("sending");
              setSent((await joinWait(email.trim(), choice)) ? "yes" : "no");
            }}
          >
            Tell me when there is one
          </Button>
        </div>
      )}
    </div>
  );
}

/** The free plan for a team it fits, and the tools Cloud replaces for a larger one, saying where one of them alone costs less. */
export function CloudBeside({ pricing, price, people }: { pricing: Pricing; price: CloudPrice | null; people: number }) {
  if (people <= FREE_SEATS && people < 16)
    return (
      <p className="m-0 text-small text-foreground">
        {people} {people === 1 ? "person" : "people"}? OneCamp is free on your own server, for up to {FREE_SEATS}. <a href="/free" className="link">Get the free plan</a>
      </p>
    );
  const b = price?.price_paise ? besideTools(people, price.price_paise / price.months, pricing.usd_rate) : null;
  if (!b) return null;
  return (
    <p className="m-0 text-small text-foreground">
      At list price Slack Pro and Notion Plus together cost {fmtUSD(b.both)} a month for {people.toLocaleString("en-US")} people; this is about {fmtUSD(b.ours)}.
      {b.oneIsLess && ` One of them alone costs less: Slack Pro is ${fmtUSD(b.chat)}.`}
    </p>
  );
}

