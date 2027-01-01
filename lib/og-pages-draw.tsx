import { cloudFromInr, cloudLive } from "@/lib/cloudPrice";
import type { ReactElement } from "react";
import { alternativeBySlug } from "@/lib/alternatives";
import { audienceBySlug } from "@/lib/audiences";
import { FREE_SEATS } from "@/lib/freePlan";
import { legalPages } from "@/lib/legalPages";
import { BASE, OG, OgBox, OgDrawers, OgSheet, PAINT, ShareCard, type Paint } from "@/lib/og-card";
import { MarkBox } from "@/lib/og-post-card";
import { PLAN } from "@/lib/plans";
import type { Pricing } from "@/lib/pricing";
import { attemptAndRefusal } from "@/lib/recordExcerpt";
import { site } from "@/lib/site";
import { dayLabel, descriptionBlocks, taskCount, templateBySlug, templates, weeksLong } from "@/lib/templates";
import { trueWords } from "@/lib/trueWords";

/**
 * The cards of the pages in lib/og-pages.ts, in the one card system
 * (lib/og-card.tsx). Each card's words are its page's own: the heading, a
 * line from under it, and one real piece of the page in its drawer's paint.
 */

/** Money on a card: rupees, en-US grouping, the sign only when its glyph was loaded. Never another currency. */
export function rupees(inr: number, sign: boolean): string {
  return sign ? `₹${inr.toLocaleString("en-US")}` : `INR ${inr.toLocaleString("en-US")}`;
}

/** The plans as drawers in the casing: each in its plan's paint, its name left and its price right. */
export function PlanDrawers({ plans }: { plans: { name: string; paint: Paint; value: string; per: string }[] }) {
  const drawer = 92;
  const gap = 12;
  const pad = 20;
  const w = 450;
  const x = 690;
  const h = plans.length * drawer + (plans.length - 1) * gap + pad * 2;
  return (
    <>
      <div style={{ position: "absolute", left: x - 12, top: BASE - 10, width: w + 40, height: 22, borderRadius: 999, background: OG.floorShade, display: "flex" }} />
      <div style={{ position: "absolute", left: x, top: BASE - h, width: w, height: h, borderRadius: 26, background: OG.casing, border: `2px solid ${OG.casingEdge}`, borderTop: `6px solid ${OG.lid}`, display: "flex", flexDirection: "column", padding: pad - 2, gap }}>
        {plans.map((p) => {
          const c = PAINT[p.paint];
          return (
            <div key={p.name} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: drawer, padding: "0 24px", borderRadius: 14, background: c.face, borderBottom: `5px solid ${c.shade}`, color: c.on }}>
              <div style={{ display: "flex", fontFamily: "Figtree", fontSize: 30, fontWeight: 700 }}>{p.name}</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <div style={{ display: "flex", fontFamily: "Figtree, Inter Rupee", fontSize: p.value.length > 9 ? 26 : 36, fontWeight: 800, letterSpacing: "-0.02em" }}>{p.value}</div>
                {p.per ? <div style={{ display: "flex", fontSize: 19, fontWeight: 600 }}>{p.per}</div> : null}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** A box with a heading painted on it and a sheet of rows inside. */
function ListBox({ paint, heading, rows, done = 0, foot }: { paint: Paint; heading: string; rows: { text: string; note?: string }[]; done?: number; foot?: string }) {
  const h = 96 + rows.length * 46 + 12 + (foot ? 36 : 0);
  return (
    <OgBox paint={paint} x={700} w={430} h={h} pad={22}>
      <div style={{ display: "flex", marginBottom: 14, fontFamily: "Figtree", fontSize: 28, fontWeight: 700, letterSpacing: "-0.01em" }}>{heading}</div>
      <OgSheet rows={rows} paint={paint} done={done} />
      {foot ? <div style={{ display: "flex", marginTop: 12, fontSize: 20, fontWeight: 600 }}>{foot}</div> : null}
    </OgBox>
  );
}

/** Two boxes side by side: the rival with how it bills, and OneCamp with its free plan. */
function Versus({ rival, fact, paint }: { rival: string; fact: string; paint: Paint }) {
  const box = (x: number, p: Paint, name: string, words: string) => (
    <OgBox paint={p} x={x} w={222} h={300} pad={24}>
      <div style={{ display: "flex", fontFamily: "Figtree", fontSize: name.length > 10 ? 26 : 32, fontWeight: 700, letterSpacing: "-0.02em" }}>{name}</div>
      <div style={{ display: "flex", marginTop: 14, fontSize: 22, fontWeight: 600, lineHeight: 1.3 }}>{words}</div>
    </OgBox>
  );
  return (
    <>
      {box(676, "plate", rival, fact)}
      {box(918, paint, "OneCamp", `Free for up to ${FREE_SEATS} people.`)}
    </>
  );
}

/**
 * A rival's billing, in the page's own words, short enough for a card: its
 * first sentence, cut at the last comma before `max` when longer. Always the
 * start of what the page says.
 */
export function leadClause(text: string, max = 70): string {
  const first = text.split(/(?<=\.)\s/)[0]!.trim();
  if (first.length <= max) return first;
  const cut = first.lastIndexOf(",", max);
  return cut > 0 ? first.slice(0, cut) + "." : first;
}

/** The area each rival's page is about, for OneCamp's box. */
const RIVAL_PAINT: Record<string, Paint> = { slack: "chat", notion: "docs" };

/** The drawer each audience's sheet is painted in. */
const AUDIENCE_PAINT: Record<string, Paint> = { agencies: "chat", india: "calendar", compliance: "agents" };

const LEGAL_ICON: Record<string, "doc" | "receipt" | "shield" | "key"> = { "privacy-policy": "shield", security: "shield", "terms-of-service": "doc", "refund-policy": "receipt", "taxes-on-services": "receipt", "account-ownership-policy": "key" };

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** What a card needs drawn with it: the plan prices and whether the rupee sign could be loaded. */
export interface DrawContext {
  pricing: Pricing;
  rupee: boolean;
}

/** The card for a page path in CARD_PAGES, or null for one with none. */
export function drawPageCard(path: string, ctx: DrawContext): ReactElement | null {
  const [, head, slug] = path.split("/");
  if (head === "alternatives" && slug) {
    const a = alternativeBySlug(slug);
    if (!a?.rival) return null;
    return <ShareCard title={`${site.name} vs ${a.rival.name}`} line={a.title} kind="Compare" path={path} piece={<Versus rival={a.rival.name} fact={leadClause(a.rival.billing)} paint={RIVAL_PAINT[a.slug] ?? "projects"} />} />;
  }
  if (head === "for" && slug) {
    const listed = audienceBySlug(slug);
    if (!listed) return null;
    const a = trueWords(listed);
    return <ShareCard title={a.title} line={a.eyebrow} path={path} piece={<ListBox paint={AUDIENCE_PAINT[a.slug] ?? "chat"} heading={a.label} rows={a.points.slice(0, 3).map((p) => ({ text: p.title }))} done={3} />} />;
  }
  if (head === "templates" && slug) {
    const t = templateBySlug(slug);
    if (!t) return null;
    const line = descriptionBlocks(t.description)[0]?.text;
    const rows = t.tasks.slice(0, 4).map((k) => ({ text: k.name, note: k.due_day !== undefined ? dayLabel(k.due_day) : undefined }));
    return <ShareCard title={`${t.name} template`} line={line} kind="Templates" path={path} piece={<ListBox paint="projects" heading={t.name} rows={rows} done={1} foot={`${taskCount(t)} tasks over ${weeksLong(t)} weeks`} />} />;
  }
  const legal = head ? legalPages[head] : undefined;
  if (legal && !slug) {
    return <ShareCard title={legal.title} line={legal.subtitle || undefined} path={path} piece={<MarkBox paint="plate" icon={LEGAL_ICON[head!] ?? "doc"} label="Updated" note={day(legal.updated)} />} />;
  }
  const { pricing, rupee } = ctx;
  switch (path) {
    case "/pricing": {
      const cloud = cloudFromInr(pricing);
      const plans = [
        { name: PLAN.free.name, paint: "projects" as Paint, value: `${FREE_SEATS} people`, per: "" },
        { name: PLAN.licence.name, paint: "calendar" as Paint, value: rupees(pricing.lifetime_inr, rupee), per: "once" },
        ...(pricing.cloud_configured && cloud ? [{ name: PLAN.cloud.name, paint: "chat" as Paint, value: rupees(cloud, rupee), per: cloudLive(pricing) ? "a month and up" : "a month" }] : []),
      ];
      return <ShareCard title="Free for small teams. Pay once when you grow." kind="Pricing" path={path} piece={<PlanDrawers plans={plans} />} />;
    }
    case "/free":
      return (
        <ShareCard
          title={`Free, for up to ${FREE_SEATS} people`}
          line="Chat, docs, projects, calls and AI teammates on your own server."
          path={path}
          piece={
            <OgBox paint="projects" x={760} w={340} h={330} pad={30}>
              <div style={{ display: "flex", fontFamily: "Figtree", fontSize: 64, fontWeight: 800, letterSpacing: "-0.03em" }}>{PLAN.free.name}</div>
              <div style={{ display: "flex", flexGrow: 1 }} />
              <div style={{ display: "flex", fontFamily: "Figtree", fontSize: 30, fontWeight: 700 }}>{`Up to ${FREE_SEATS} people`}</div>
              <div style={{ display: "flex", marginTop: 6, fontSize: 22, fontWeight: 600 }}>No card, no email</div>
            </OgBox>
          }
        />
      );
    case "/tour":
      return <ShareCard title="The launch film" line="An AI agent stopped from overstepping, then the app: chat, docs and tasks, on your server." path={path} piece={<MarkBox paint="plate" icon="play" label="Launch film" />} />;
    case "/compare":
      return <ShareCard title="One box, or a pile of them" line="What each tool does better than OneCamp comes first." kind="Compare" path={path} piece={<OgDrawers />} />;
    case "/open-source":
      return <ShareCard title="OneCamp is open source" line="The server, the web app, the desktop app and the Omarchy kit are all on GitHub." path={path} piece={<MarkBox paint="plate" icon="github" label="AGPL-3.0 inside, MIT around it" />} />;
    case "/verify":
      return <ShareCard title="Verify a record" line="See whether a file from OneCamp was changed after it was made." path={path} piece={<ListBox paint="agents" heading="The record" rows={attemptAndRefusal.map((r) => ({ text: `#${r.seq} ${r.action}` }))} />} />;
    case "/docs":
      return <ShareCard title="The manual" line="Install OneCamp on your server, keep it running, and use what is in it." kind="Docs" path={path} piece={<MarkBox paint="docs" icon="doc" label="Docs" />} />;
    case "/blog":
      return <ShareCard title="Notes from building OneCamp" line="What shipped, what broke, and what changed because of it." kind="Blog" path={path} piece={<MarkBox paint="plate" icon="doc" label="Blog" />} />;
    case "/changelog":
      return <ShareCard title="What's new" line="Everything OneCamp has shipped, newest first." kind="Changelog" path={path} piece={<MarkBox paint="projects" icon="megaphone" label="Changelog" />} />;
    case "/about":
      return <ShareCard title="One person builds OneCamp, in Bengaluru" line="OneMana Solutions is a one-person company." kind="About" path={path} piece={<MarkBox paint="plate" icon="user" label="About" />} />;
    case "/templates":
      return (
        <ShareCard
          title="Start a project with its plan already in it"
          line="Each template is a whole plan."
          kind="Templates"
          path={path}
          piece={<ListBox paint="projects" heading="Templates" rows={templates.slice(0, 4).map((t) => ({ text: t.name, note: `${taskCount(t)} tasks` }))} foot={`${templates.length} templates, free`} />}
        />
      );
  }
  return null;
}
