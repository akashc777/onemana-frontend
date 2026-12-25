"use client";

import { guessCountry } from "@/lib/guessCountry";
import Script from "next/script";
import { choiceLabel, choicePerPerson, choicePrice, cloudChoices, cloudPlanCode, paymentTerms, yearlySaving, type Billing } from "@/lib/paymentTerms";
import { useEffect, useRef, useState } from "react";
import { useCheckout } from "@/hooks/useCheckout";
import { useCloudStock } from "@/hooks/useCloudStock";
import { shut, shutButton, type CloudSize } from "@/lib/cloudStock";
import { CLOUD_FINAL, moneyBackDays, moneyBackPromise, termsWithException } from "@/lib/moneyBack";
import { indianStates } from "@/lib/states";
import { checkIndianBilling } from "@/lib/gstin";
import { countries } from "@/lib/countries";
import { contactForCheckout, dialPrefix, phoneForCountry } from "@/lib/dialCodes";
import { CLOUD_HAS_LICENCE, cloudBenefits, lifetimeBenefits } from "@/lib/content";
import { defaultPricing, fmtUSD, fmtINR, currencyNote, priceWithEstimate, setupEstimateFor, type Pricing } from "@/lib/pricing";
import { regionFor } from "@/lib/visitorCurrency";
import { taxIdLabel } from "@/lib/invoiceFields";
import { RegionProvider } from "@/hooks/useVisitorRegion";
import { livePricing } from "@/hooks/useDayPricing";
import { PlanPrice } from "@/components/site/PlanPrice";
import { WAIT_LIST } from "@/components/site/CloudPicker";
import { HeldNote, LiveCloudPlan } from "@/components/site/HeldPrice";
import { useHeldPrice } from "@/hooks/useHeldPrice";
import { CLOUD_FACTS, chargedOf, choiceFromParams, cloudLive, liveCheckoutDescription, priceFromSizes, type CloudChoice } from "@/lib/cloudPrice";
import { MoneyRule } from "@/components/site/MoneyRule";
import { CLOUD_CHOICE_GROUP, CLOUD_SIZE, PLAN } from "@/lib/plans";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StockLine, StockWaysOn } from "@/components/site/CloudStock";
import { SubscribeForm } from "@/components/site/SubscribeForm";
import { site } from "@/lib/site";
import { PageHeader } from "@/components/site/PageHeader";
import { SECTION_END } from "@/components/ui/Section";
import { FREE_SEATS, PEOPLE } from "@/lib/freePlan";
import { Select } from "@/components/ui/Select";
import { FIELD_HINT, FIELD_LABEL, Field } from "@/components/ui/Field";
import { Segmented } from "@/components/ui/Segmented";
import { WorkspaceAddressField } from "@/components/site/WorkspaceAddressField";
import { EDITION_CHOICES, type EditionChoice, type SlugVerdict } from "@/lib/workspaceAddress";
import { CloudGlyph, KeyGlyph } from "@/components/site/Glyphs";
import { PlanBenefit } from "@/components/site/PlanCard";
import { AreaRow } from "@/components/site/Areas";
import { Icon } from "@/components/ui/icons";

export type Plan = "lifetime" | "cloud";
const PLANS: readonly Plan[] = ["lifetime", "cloud"];

/** The store's own words when it took no order for want of a server, over the pay button. */
function StoreSaid({ words }: { words: string }) {
  return (
    <p role="alert" className="flex gap-2.5 rounded-ctl bg-muted px-3.5 py-3 text-small text-foreground ring-1 ring-inset ring-border">
      <Icon name="info" className="mt-0.5 text-muted-foreground" />
      <span>{words}</span>
    </p>
  );
}

/**
 * The checkout: the plan, its price, and the form that opens Razorpay.
 *
 * The page (app/buy/page.tsx) is a server component that reads the link's
 * plan and the live pricing and hands them in, so the first HTML a buyer gets
 * is this page and not a "Loading…" line: reading the query with
 * useSearchParams made the whole page render in the browser, after its
 * JavaScript, and the footer jumped down the screen when it did. The plans
 * are compared on /pricing#plans, linked under the form, not drawn here.
 *
 * Payment behaviour is unchanged: the same checks, the same useCheckout
 * calls and the same Razorpay script, and pricing is still fetched again
 * once the page is open.
 */
export function BuyCheckout({
  initialPlan,
  initialBilling,
  initialPricing,
  initialChoice,
  initialCountry,
}: {
  initialPlan: Plan;
  initialBilling: Billing;
  initialPricing: Pricing;
  /** People, country and period the link names, for a live Cloud price. */
  initialChoice?: CloudChoice;
  /** The country to open on, instead of guessing it in the browser (tests render each region with it). */
  initialCountry?: string;
}) {
  const { busy, asking, error, setError, start, startCloud } = useCheckout();
  const [scriptReady, setScriptReady] = useState(false);
  const [plan, setPlan] = useState<Plan>(initialPlan);
  const [pricing, setPricing] = useState<Pricing>(initialPricing);
  // Monthly unless the buyer chooses otherwise; the choice is only offered
  // once a yearly plan exists to charge it.
  // ?size=business opens on Business (the pricing page and the "outgrowing
  // its machine" email link here); it only sticks once Business is on sale.
  const [billing, setBilling] = useState<Billing>(initialBilling);

  useEffect(() => {
    // A refresh that fails hands back the built-in fallback (the same object,
    // defaultPricing); the page already has the live prices from the server,
    // so a failed refresh must not replace them with the fallback's.
    // One request per page load, shared with the price card's day check
    // (hooks/useDayPricing).
    livePricing().then((fresh) => {
      if (fresh !== defaultPricing) setPricing(fresh);
    });
  }, []);

  const [email, setEmail] = useState("");
  // What a refused submit says, field by field, under each field (site.md
  // S10): the field takes the danger ring, shakes once (or flashes, for
  // reduced motion), points at its words with aria-describedby, and the first
  // one takes focus. A box above the pay button said it a screen away.
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [focusField, setFocusField] = useState<CheckedField | null>(null);
  const clearFieldError = (field: CheckedField) =>
    setFieldErrors((errs) => {
      if (!errs[field]) return errs;
      const next = { ...errs };
      delete next[field];
      return next;
    });
  useEffect(() => {
    if (!focusField) return;
    document.getElementById(FIELD_IDS[focusField])?.focus();
    setFocusField(null);
  }, [focusField]);
  const errorFor = (field: CheckedField) => (fieldErrors[field] ? { id: `${FIELD_IDS[field]}-error`, text: fieldErrors[field]! } : null);
  // A refused field is marked, shakes once, and is described by its words.
  const invalidProps = (field: CheckedField) =>
    fieldErrors[field]
      ? ({ "aria-invalid": true, "data-shake": true, "aria-describedby": `${FIELD_IDS[field]}-error` } as const)
      : {};
  const [name, setName] = useState("");
  // Cloud: the workspace's address and whether it has AI, chosen before paying
  // so building starts from the payment itself. See lib/workspaceAddress.
  const [slug, setSlug] = useState("");
  // A submit refused because of the address: the field shakes once, until the
  // address changes. The live check alone never shakes it (K7).
  const [addressRefused, setAddressRefused] = useState(false);
  const changeSlug = (next: string) => {
    setSlug(next);
    setAddressRefused(false);
    clearFieldError("address");
  };
  const [addressVerdict, setAddressVerdict] = useState<SlugVerdict | null>(null);
  const [edition, setEdition] = useState<EditionChoice>("ai");
  // A first guess from the browser, replaced on mount; see lib/guessCountry.
  const [country, setCountry] = useState(initialCountry ?? "US");
  const [gstin, setGstin] = useState("");
  const [stateName, setStateName] = useState("");
  // Starts with the buyer's calling code; see lib/dialCodes.
  const [phone, setPhone] = useState(dialPrefix(initialCountry ?? "US"));
  // Outside India, optional, for the invoice (lib/invoiceFields).
  const [company, setCompany] = useState("");
  const [address, setAddress] = useState("");
  const [taxId, setTaxId] = useState("");
  // The reader's language, for digit grouping in the estimate; set on mount.
  const [locale, setLocale] = useState("en-US");
  const changeCountry = (next: string) => {
    setPhone((current) => phoneForCountry(current, country, next));
    setCountry(next);
  };
  useEffect(() => {
    setLocale(navigator.languages?.[0] || navigator.language || "en-US");
    if (initialCountry) return;
    const guessed = guessCountry(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      navigator.languages ?? [navigator.language],
      new Set(countries.map((c) => c.code)),
    );
    setPhone((current) => phoneForCountry(current, "US", guessed));
    setCountry(guessed);
  }, [initialCountry]);

  const isIndia = country === "IN";
  // The money words follow the country chosen here, not a guess: the
  // estimate's currency, and GST only for India (lib/pricing taxWords).
  const region = regionFor(country, locale);
  const isCloud = plan === "cloud";
  const choices = cloudChoices(pricing);
  // A choice that is not on sale (a stale link, a plan removed) falls back to
  // Team monthly rather than sending a plan code checkout would refuse.
  const choice: Billing = isCloud && choices.includes(billing) ? billing : "monthly";
  const yearly = choice === "yearly";
  const business = choice === "business";
  const saving = yearlySaving(pricing);
  // Whether a server can be had for this size, before any money: while it
  // can't, the button stays shut. The checkout asks the store once more itself.
  const { stock, ask: askStock, refuse } = useCloudStock(initialPricing.cloud_stock);
  const size: CloudSize = business ? "business" : "team";
  // Cloud at a live price: the choice is people, country and period, and what
  // is paid is a quote, which says by itself whether there is a server. Null
  // while Cloud is sold at its fixed prices.
  const live = isCloud ? cloudLive(pricing) : null;
  const mine = isCloud && !live ? stock?.[size] : undefined;
  const noServer = shut(mine);
  // The policy's one exception, for Cloud: no server in time, and the payment is sent back.
  const days = isCloud ? moneyBackDays(pricing) : 0;
  const promise = noServer ? "" : moneyBackPromise(days);
  // How long it takes is said once: by the stock line when it knows, and not at all while there is no server.
  const saysTime = !noServer && !mine?.ready;
  const setupShort = saysTime ? setupEstimateFor(pricing, business)?.short : undefined;
  const setupSentence = saysTime ? setupEstimateFor(pricing, business)?.sentence : undefined;
  const price = choicePrice(choice, pricing);
  const showChoices = isCloud && !live && choices.length > 1;
  const [wanted, setWanted] = useState<CloudChoice>(initialChoice ?? choiceFromParams({}));
  // The store went back to its fixed prices while this page was open.
  const [backToFixed, setBackToFixed] = useState(false);
  const held = useHeldPrice(wanted, setWanted, live && wanted.region === "any" && wanted.period === "month" ? priceFromSizes(live, wanted.people) : null, !!live, (fixed) => {
    setPricing(fixed);
    setBackToFixed(true);
    void askStock();
    // Who chose a year keeps it, where a yearly plan is on sale.
    if (wanted.period === "year") setBilling("yearly");
  });

  // Asking the store to hold or confirm the price is part of paying: the button says so.
  const paying = busy || (!!live && held.checking);
  // Nothing to press until the note over the button is read: the bar stays in
  // its place then, and doesn't lie over that note on a phone.
  const nothingToPay = !!live && (!held.price?.price_paise || !!held.changed || !!held.failed);
  const greyed = noServer || nothingToPay;
  // In the plan's card, and beside a refusal, where the buyer is reading by then.
  const waysOn = isCloud && !live && <StockWaysOn stock={stock} size={size} pricing={pricing} onSize={(s) => setBilling(s === "business" ? "business" : "monthly")} />;
  // The rupees on the payment window; none while a live price can't be paid.
  const onWindow = live ? (held.price && !nothingToPay ? chargedOf(held.price, isIndia) / 100 : 0) : isCloud ? price.inr : pricing.lifetime_inr;
  // Paying from further up the form can end in that note, which is brought
  // into view. Only after a press: a buyer who is typing stays where they are.
  const pressed = useRef(false);
  const noteBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!nothingToPay || !pressed.current) return;
    pressed.current = false;
    noteBox.current?.scrollIntoView?.({ block: "center" });
  }, [nothingToPay]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (noServer) return;
    // Every field that needs fixing says so at once, each under itself.
    const errs: FieldErrors = {};
    // A name the check refused is said here, before the payment window opens.
    // One still being checked goes ahead: the backend checks it again before
    // the window opens, and once more when the payment arrives.
    if (isCloud && slug.length < 3) errs.address = "Choose an address for your workspace: at least 3 letters or numbers.";
    else if (isCloud && addressVerdict && !addressVerdict.canPay) errs.address = addressVerdict.text;
    if (!email.trim()) errs.email = isCloud ? "Please enter your email: you sign in to your workspace with it." : "Please enter your email: your licence key is sent there.";
    // What goes on an Indian tax invoice is checked here, before payment; see lib/gstin.
    const billing = isIndia ? checkIndianBilling(gstin, stateName) : { ok: true as const, gstin: "", state: "", stateCode: "" };
    if (!billing.ok) errs.gstin = billing.error;
    setFieldErrors(errs);
    setAddressRefused(Boolean(errs.address));
    const first = CHECKED_FIELDS.find((f) => errs[f]);
    if (first || !billing.ok) {
      setError("");
      if (first) setFocusField(first);
      return;
    }
    if (isIndia && billing.state !== stateName) setStateName(billing.state);
    if (!scriptReady) {
      setError("Payment library is still loading. Please try again in a moment.");
      return;
    }
    const input = {
      email: email.trim(),
      name: name.trim(),
      country,
      gstin: billing.gstin,
      state: billing.state,
      state_code: billing.stateCode,
      phone: contactForCheckout(phone),
      // Abroad only; the backend keeps none of them for India.
      ...(isIndia ? {} : { company: company.trim(), address_line: address.trim(), tax_id: taxId.trim() }),
    };
    if (live) {
      pressed.current = true;
      const quote_id = await held.ready();
      if (!quote_id) return;
      await startCloud({ ...input, quote_id, slug, edition }, contactForCheckout(phone), (a) => void held.refuse(a.said ?? ""), { description: liveCheckoutDescription(held.price), renew: held.renew });
    } else if (isCloud) await startCloud({ ...input, plan_code: cloudPlanCode(choice), slug, edition }, contactForCheckout(phone), (a) => refuse(size, a));
    else await start(input, contactForCheckout(phone));
  }

  const benefits = live ? [...cloudBenefits.filter((b) => b !== CLOUD_HAS_LICENCE), ...CLOUD_FACTS.slice(1)] : isCloud ? cloudBenefits : lifetimeBenefits;

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onReady={() => setScriptReady(true)}
        onLoad={() => setScriptReady(true)}
      />
      <PageHeader
        compact
        title="Buy OneCamp"
        subtitle={
          isCloud
            ? // How long, from the backend's one estimate in its short form
              // (site.md B1); the whole sentence sits under the pay button.
              `Managed hosting, set up for you. ${setupShort ? `Live ${setupShort}.` : "We email you the moment it is live."}`
            : "A licence for your own server. Pay once, for any number of people."
        }
      />
      {/* Two rows on a wide screen: the plan, then "Try it before you pay"
          under it, with the form beside both. The first row is the plan's
          own height and the second takes what the form needs beyond it:
          with two equal rows the form's height split between them, and on
          Cloud "Try it before you pay" sat 146 px below the plan. */}
      <section className={SECTION_END}>
        <div className="container-x grid grid-cols-1 gap-10 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-y-4">
          <aside className="min-w-0 lg:col-start-1 lg:row-start-1">

            {/* Plan switch: a radiogroup, one Tab stop with the arrows
                (storefront audit K1), each segment in its plan's hue. Below
                380 px the two labels do not fit side by side, and one wrapped
                while the other did not: the qualifier is then read but not
                shown. */}
            <Segmented
              label="Licence or Cloud"
              options={PLANS}
              value={plan}
              onChange={setPlan}
              className="grid text-small"
              itemClass="min-h-11 px-3 py-2 max-sm:px-1.5 font-[510] text-muted-foreground sm:min-h-8 inline-flex items-center justify-center gap-2"
              option={(p) => (
                <>
                  {p === "lifetime" ? (
                    <span>Licence<span className="sr-only min-[380px]:not-sr-only">, self-hosted</span></span>
                  ) : (
                    <span>Cloud<span className="sr-only min-[380px]:not-sr-only">, run by us</span></span>
                  )}
                </>
              )}
            />

            {/* THE FREE PLAN, WHERE THE PRICE IS. A team of under 25 that reaches
                this page about to pay for something it can run free has been
                failed by us, not saved a sale: it either pays and feels misled
                later, or leaves to think about it and does not come back. The
                same offer used to sit below the form, four screens down on a
                phone. The licence card below says what paying adds. */}
            {!isCloud && (
              <p className="mt-4 border-l-2 border-line-3 pl-4 text-small text-muted-foreground">
                Up to {FREE_SEATS} people? OneCamp is free for you.{" "}
                <a href="/free" className="link font-medium">
                  {PLAN.free.cta}
                </a>
                , no card or email needed.
              </p>
            )}

            {/* The plan in its hue, the one its card has on /pricing: sun for
                the licence, sky for Cloud. */}
            {/* No rings behind the price: a faint ring cut by the card's edge
                crossed the figure and read as a stray line, not a drawing
                (design/site-polish/AUDIT.md, D2). The plan's hue is its dot
                and its glyph. */}
            <div className="relative isolate mt-6 overflow-hidden rounded-2xl bg-card shadow-e1">
              <div className="p-6">
              <span className="flex items-center gap-2 text-body font-[590] text-foreground">
                {isCloud ? <CloudGlyph className="size-4 shrink-0 text-muted-foreground" /> : <KeyGlyph className="size-4 shrink-0 text-muted-foreground" />}
                {live ? PLAN.cloud.name : isCloud ? (business ? CLOUD_SIZE.business : CLOUD_SIZE.team) : PLAN.licence.name}
              </span>
              {/* The price the plan cards draw (components/site/PlanPrice), for
                  the country chosen in the form: the buyer's own money first
                  and the rupee charge under it, rupees and GST in India, the
                  dollars when the backend charges the licence in dollars.
                  The pay button below says the rupees first: they are what
                  the payment window shows. */}
              <RegionProvider region={region}>
                {live ? <LiveCloudPlan pricing={pricing} choice={wanted} onChange={setWanted} held={held} email={email} /> : <PlanPrice
                  pricing={pricing}
                  inr={isCloud ? price.inr : pricing.lifetime_inr}
                  cadence={isCloud ? price.per : "one-time"}
                  licence={!isCloud}
                  perPerson={isCloud ? choicePerPerson(choice, pricing) : 0}
                  why="/pricing#currency"
                  className="mt-4"
                />}
              </RegionProvider>
              {!live && <p className="mt-2 text-caption text-muted-foreground">
                {isCloud
                  ? business
                    ? `A larger server ${PEOPLE.cloud(pricing.business_seats)} and a self-host licence included`
                    : `${yearly && saving ? `${saving}, a` : "A"} server ${PEOPLE.cloud(pricing.cloud_seats)} and a self-host licence included`
                  : pricing.charge_usd && !isIndia
                    ? PEOPLE.licence
                    : isIndia
                      ? `${PEOPLE.licence}, with a GST invoice`
                      : `${PEOPLE.licence}, no tax added at checkout`}
              </p>}
              {showChoices && (
                /* Each choice is its name over what it adds, the three alike,
                   in the words the Cloud card on /pricing uses (lib/plans
                   CLOUD_CHOICE): as one line, "Team yearly · 2 months free"
                   wrapped beside one-line neighbours. One Tab stop with the
                   arrows (storefront audit K2: a radiogroup that did not act
                   like one). On a phone each choice is a third of the card,
                   so it takes /pricing's sizes there (12 px over 11 px) and
                   2 px a side: "Team monthly" stays on one line. */
                <Segmented
                  label={CLOUD_CHOICE_GROUP}
                  options={choices}
                  value={choice}
                  onChange={setBilling}
                  className="mt-4 grid text-caption"
                  itemClass="flex min-h-11 flex-col items-center justify-center px-0.5 py-1.5 text-[12px] leading-4 text-muted-foreground sm:text-caption"
                  option={(b) => {
                    const { name, detail } = choiceLabel(b, pricing);
                    return (
                      <>
                        <span className="font-medium">{name}</span>
                        <span className="text-[11px] font-normal leading-3 sm:text-caption">{detail}</span>
                      </>
                    );
                  }}
                />
              )}
              {isCloud && !live && <StockLine id="cloud-stock" stock={stock} size={size} pricing={pricing} className="mt-4" />}
              {promise && (!live || !!held.price?.price_paise) && <p className={`m-0 ${live ? "mt-4" : "mt-2"} text-small text-foreground`}>{promise}</p>}
              {waysOn}
              {/* All of OneCamp, in each area's colour (v3.1). */}
              <AreaRow className="mt-5" />
              <ul className="mt-5 space-y-2.5 border-t border-border pt-5 text-small text-foreground">
                {benefits.map((b) => (
                  <PlanBenefit key={b}>{b}</PlanBenefit>
                ))}
              </ul>
              </div>
              {/* THE MONEY RULE, BEFORE THE FORM. No trials and no refunds is a
                  standing decision; said here, on the card's sunken foot, offer
                  first: the demo and the free plan, then the rule (B2). */}
              <div className="flex flex-col gap-3 bg-muted px-6 py-4 shadow-[inset_0_1px_0_var(--line-c)] sm:flex-row sm:items-center sm:justify-between">
                <p className="m-0 text-small text-foreground">
                  {/* Its last sentence stands with the exception, above and by the button, when there is one. */}
                  <MoneyRule final={days > 0 ? "" : isCloud ? CLOUD_FINAL : undefined} />
                </p>
                <ButtonLink href={site.demoStartUrl} external variant="ghost" size="sm" className="shrink-0 max-md:min-h-11">
                  Open the live demo
                </ButtonLink>
              </div>
            </div>
          </aside>

          <form onSubmit={handleSubmit} onFocus={live ? held.begin : undefined} onChange={live ? held.heard : undefined} className="pay-form h-fit space-y-5 rounded-2xl bg-card p-6 shadow-e2 sm:p-7 lg:sticky lg:top-[88px] lg:col-start-2 lg:row-span-2 lg:row-start-1" noValidate>
            {isCloud && (
              <>
                <Field label="Workspace address" required error={errorFor("address")}>
                  <WorkspaceAddressField value={slug} onChange={changeSlug} onVerdict={setAddressVerdict} inputClassName={inputCls} refused={addressRefused} errorId={errorFor("address")?.id} />
                </Field>
                <fieldset>
                  <legend className={FIELD_LABEL}>AI features</legend>
                  {/* Two choice cards, the chosen one tinted, ringed and
                      ticked: chosen by more than colour (storefront audit K3,
                      a brand border and fill alone), one Tab stop with the
                      arrows. */}
                  <Segmented
                    kind="chip"
                    label="AI features"
                    options={EDITION_CHOICES.map((c) => c.value)}
                    value={edition}
                    onChange={setEdition}
                    className="grid gap-2 sm:grid-cols-2"
                    itemClass={(_, on) => `relative flex flex-col justify-start rounded-md px-3.5 py-2.5 pr-9 text-left [--ix-ground:rgb(var(--card))] ${on ? "" : "shadow-e1"}`}
                    option={(value, on) => {
                      const c = EDITION_CHOICES.find((e) => e.value === value)!;
                      return (
                        <>
                          <span className="block text-small font-medium text-foreground">{c.label}</span>
                          <span className="mt-0.5 block text-caption text-muted-foreground">{c.hint}</span>
                          {on && <Icon name="check" className="absolute right-3 top-3 text-brand-ink" />}
                        </>
                      );
                    }}
                  />
                </fieldset>
              </>
            )}
            <Field
              label="Email"
              required
              hint={isCloud ? "You sign in to your workspace with it, and your invoices are sent here." : "Your licence key and invoice are sent here."}
              error={errorFor("email")}
            >
              <input
                id={FIELD_IDS.email}
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                {...invalidProps("email")}
                className={inputCls}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </Field>
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Your name or company…" autoComplete="name" />
            </Field>
            <div>
              <Select label="Country" value={country} onChange={changeCountry} options={COUNTRY_OPTIONS} />
              {live && !isIndia && <span className={FIELD_HINT}>Paying with a card issued in India? Choose India: you pay the price with GST.</span>}
            </div>
            {isIndia && (
              <>
                <Select
                  label="State"
                  hint="For your GST invoice (place of supply)."
                  value={stateName}
                  onChange={(next) => {
                    setStateName(next);
                    // A GSTIN refused for naming another state may now agree.
                    clearFieldError("gstin");
                  }}
                  placeholder="Select state"
                  options={STATE_OPTIONS}
                />
                <Field label="GSTIN (optional)" hint="Add to claim input tax credit (B2B)." error={errorFor("gstin")}>
                  <input
                    id={FIELD_IDS.gstin}
                    value={gstin}
                    onChange={(e) => {
                      setGstin(e.target.value.toUpperCase());
                      clearFieldError("gstin");
                    }}
                    {...invalidProps("gstin")}
                    className={inputCls}
                    placeholder="29ABCDE1234F1Z5"
                    maxLength={15}
                  />
                </Field>
              </>
            )}
            {!isIndia && (
              /* Optional, folded away: most buyers pay as themselves. A
                 company abroad needs its name, address and tax number on the
                 invoice to expense it (owner decision D2). */
              <details className="group rounded-ctl bg-muted px-3.5 py-2.5 ring-1 ring-inset ring-border" open={Boolean(company || address || taxId)}>
                <summary className="-my-2.5 flex min-h-11 cursor-pointer list-none items-center justify-between text-small font-[510] text-foreground [&::-webkit-details-marker]:hidden">
                  Add company details for the invoice
                  <Icon name="plus" className="text-muted-foreground transition-transform duration-pop group-open:rotate-45" />
                </summary>
                <div className="mt-3 space-y-4">
                  <Field label="Company name">
                    <input value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} maxLength={120} autoComplete="organization" />
                  </Field>
                  <Field label="Billing address">
                    <input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} maxLength={300} autoComplete="street-address" />
                  </Field>
                  <Field label={`${taxIdLabel(country)} (optional)`}>
                    <input value={taxId} onChange={(e) => setTaxId(e.target.value.toUpperCase())} className={inputCls} maxLength={32} />
                  </Field>
                </div>
              </details>
            )}
            <Field label="Mobile (optional)" hint="The payment window asks for one; give it here and it opens filled in.">
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="With country code, e.g. +1 415 555 0100" autoComplete="tel" inputMode="tel" />
            </Field>

            {/* What the payment window will show, said before it opens (plan
                A7): the rupee amount, and a bank that may ask to approve a
                payment to an Indian company. Both stop a buyer abroad when
                they come as a surprise. */}
            {!isIndia && !(pricing.charge_usd && !isCloud) && (
              <p key={country} className="fx-fade flex gap-2.5 rounded-ctl bg-muted px-3.5 py-3 text-small text-foreground ring-1 ring-inset ring-border">
                <Icon name="info" className="mt-0.5 text-camp-sky" />
                <span>
                Razorpay shows the amount in rupees{onWindow ? ` (${fmtINR(onWindow)})` : ""}. Your bank may ask you to
                approve a payment to an Indian company; that&apos;s expected.
                </span>
              </p>
            )}

            {live && (
              <RegionProvider region={region}>
                <div ref={noteBox} className="grid gap-3 empty:hidden">
                  {/* Once a price is held again its own note says so, and this would say the opposite beside it. */}
                  {held.said && !held.changed && !held.price?.price_paise && (
                    <div className="grid gap-2">
                      <StoreSaid words={held.said} />
                      {held.price && held.price.reason !== "paused" && held.price.reason !== "too_many_people" && (
                        <a href={`#${WAIT_LIST}`} className="link inline-flex min-h-11 items-center justify-self-start text-small sm:min-h-8">Ask us to tell you when there is one</a>
                      )}
                    </div>
                  )}
                  <HeldNote pricing={pricing} held={held} />
                </div>
              </RegionProvider>
            )}
            {isCloud && !live && backToFixed && (
              <p role="status" className="flex gap-2.5 rounded-ctl bg-muted px-3.5 py-3 text-small text-foreground ring-1 ring-inset ring-border">
                <Icon name="info" className="mt-0.5 text-muted-foreground" />
                <span>Cloud&apos;s prices have changed since you opened this page. Today&apos;s are above, and nothing has been charged.</span>
              </p>
            )}
            {error && (
              <p role="alert" className="fx-slide flex gap-2.5 rounded-xl border-l-[3px] border-danger bg-card px-4 py-3 text-small text-foreground shadow-e1">
                <Icon name="alert" className="mt-0.5 text-danger-ink" />
                <span>{error}</span>
              </p>
            )}

            {mine?.said && (
              <div className="grid gap-2">
                <StoreSaid words={mine.said} />
                {waysOn}
              </div>
            )}

            {/* On a phone the button stays in reach while the form is in view
                (site.md B4): sticky at the foot, on the page at 90% with an e3
                edge. Its width never changes, busy or not. */}
            {/* .pay-bar (globals.css): it lets go of the foot while a field
                has focus, so a keyboard that resizes the page never puts the
                bar over the field being typed into (storefront audit K8).
                With no price there is nothing to press, so it waits in its
                place and covers no field. With no server it has no shadow:
                round a grey button it would look like a card. */}
            <div className={`pay-bar ${nothingToPay ? "" : `sticky bottom-3 z-20 bg-background/95 ${noServer ? "" : "shadow-e3 "}`}-mx-2 rounded-ctl p-2 md:static md:mx-0 md:bg-transparent md:p-0 md:shadow-none`}>
            {/* Its words wrap, balanced, rather than run out of the form: a
                button keeps one line (ui-btn), and these are the site's
                longest, a price and its estimate (at 390 px they overflowed). */}
            {/* The lock is part of the words, so wrapped it rides beside the
                first word and the words centre as one. Busy, "Processing…"
                sits over the label made invisible: the button keeps its
                height (two lines stay two lines) and nothing under it jumps.
                Shut for want of a server or a price, or asking for one, it is drawn solid:
                its words are read then, and the form scrolls under the bar. */}
            <Button type="submit" disabled={paying || noServer || (!!live && !held.canPay)} aria-describedby={noServer ? "cloud-stock" : undefined} variant={greyed ? "ghost" : "brand"} size="xl" className={`w-full min-w-0 whitespace-normal text-balance ${greyed ? "!bg-muted !text-muted-foreground !shadow-none disabled:!opacity-100" : asking && mine ? "disabled:!opacity-100" : ""}`}>
              <span className="grid min-w-0 place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
                <span aria-hidden={paying || undefined} className={paying ? "invisible" : undefined}>
                  {!noServer && <PayLock />}
                  {noServer
                    ? shutButton(mine)
                    : live
                    ? held.price && !nothingToPay
                      ? `Subscribe for ${priceWithEstimate(pricing, chargedOf(held.price, isIndia) / 100, region, held.price.period === "year" ? "/yr" : "/mo")}${isIndia ? " with GST" : ""}`
                      : "Subscribe"
                    : isCloud
                    ? // The chosen plan's own price: Business once read Team's here.
                      // The rupees first, the figure on Razorpay's window (plan A6).
                      `Subscribe for ${priceWithEstimate(pricing, price.inr, region, price.per)}`
                    : pricing.charge_usd
                      ? `Pay ${isIndia ? fmtINR(pricing.lifetime_inr) : fmtUSD(pricing.lifetime_usd)} & get your key`
                      : `Pay ${priceWithEstimate(pricing, pricing.lifetime_inr, region)} and get your key`}
                </span>
                {paying && (
                  <span>
                    <PayLock />
                    {asking && mine ? "Checking for a server…" : "Processing…"}
                  </span>
                )}
              </span>
            </Button>
            {isCloud && <p role="status" className="sr-only">{asking && mine ? "Checking for a server. This can take a few seconds." : ""}</p>}
            </div>
            {/* The one sentence about money that has to be read before it is
                spent. The policy says it; here is where the buyer is. */}
            {/* Under the button, where they reassure at the moment of paying (B4). */}
            <ul className="m-0 list-none space-y-2 p-0 text-caption">
              <li className="flex gap-2 text-muted-foreground">
                <Icon name="lock" size={14} className="mt-0.5" />
                Secure payment via Razorpay. We never see your card details.
              </li>
              <li className="flex gap-2 text-foreground">
                <Icon name="info" size={14} className="mt-0.5 text-muted-foreground" />
                {termsWithException(live ? paymentTerms(wanted.period === "year" ? "yearly" : "monthly") : paymentTerms(isCloud ? choice : "lifetime"), days)}
              </li>
              <li className="flex gap-2 text-muted-foreground">
                <Icon name="globe" size={14} className="mt-0.5" />
                {currencyNote(pricing, { cloud: isCloud, region })}
              </li>
              {isCloud && setupSentence && <li className="pl-[22px] text-muted-foreground">{setupSentence}</li>}
            </ul>
            {/* 13 px, with the site's link: it was 12 px with a third link look (K9). */}
            <p className="text-caption text-muted-foreground">
              By {isCloud ? "subscribing" : "purchasing"} you agree to our{" "}
              <a href="/terms-of-service" className="link">terms of service</a> and{" "}
              <a href="/refund-policy" className="link">refund policy</a>. Not sure which plan?{" "}
              <a href="/pricing#plans" className="link">Compare plans</a>.
            </p>
          </form>

          {/* AFTER THE FORM IN THE PAGE, beside the product on a wide screen. On a
              phone the columns stack in page order, and these used to sit between
              the price and the form: a buyer who had decided scrolled past "Try it
              before you pay" and "Not buying today?" for four screens to find where
              to pay. Now the form follows the price; these follow the form. */}
          <div className="lg:col-start-1 lg:row-start-2">
            {/* The demo, the one thing this page once did not offer, is on the
                summary card's foot now (B2), beside the money rule. */}
            {/* Only one of the thirty ever came back on another day, so there is no
                consideration cycle to catch them in later. Either we can reach them
                or they are gone. */}
            <div className="border-t border-border pt-6 lg:mt-2">
              <p className="font-[590] text-foreground">Not buying today?</p>
              <p className="mt-1 text-small text-muted-foreground">
                Leave your address and we will tell you when the {live ? "licence terms" : "price or the licence terms"}{" "}
                change, and when something ships that you asked for.
              </p>
              <div className="mt-3">
                <SubscribeForm
                  source="buy"
                  cta="Email me updates"
                  hint={`Only product announcements: new releases, and changes to the ${live ? "" : "price or "}licence terms. Unsubscribe in one click.`}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

const inputCls =
  "ui-field";

/** The fields a submit checks, in the order they sit in the form: focus goes to the first that needs fixing. */
/** The pay button's lock, inline with its words, beside the first one. */
function PayLock() {
  return <Icon name="lock" className="mr-1.5 inline-block align-[-0.125em]" />;
}

const CHECKED_FIELDS = ["address", "email", "gstin"] as const;
type CheckedField = (typeof CHECKED_FIELDS)[number];
type FieldErrors = Partial<Record<CheckedField, string>>;
/** Each checked field's control (the address field names its own). */
const FIELD_IDS: Record<CheckedField, string> = { address: "workspace-address", email: "buy-email", gstin: "buy-gstin" };

/** The select's options, built once rather than on every keystroke in the form. */
const COUNTRY_OPTIONS = countries.map((c) => ({ value: c.code, label: c.name }));
const STATE_OPTIONS = indianStates.map((s) => ({ value: s.name, label: s.name }));
