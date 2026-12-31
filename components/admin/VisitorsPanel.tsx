"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { adminApi, type VisitStats, type FunnelStop } from "@/lib/adminApi";
import { countryName, countryFlag } from "@/lib/geo";
import { OwnBrowsersCard } from "./OwnBrowsersCard";
import { PanelBoundary } from "./PanelBoundary";

// Map is client-only (react-simple-maps fetches its topojson at runtime).
const VisitorMap = dynamic(() => import("./VisitorMap").then((m) => m.VisitorMap), {
  ssr: false,
  loading: () => <p className="py-16 text-center text-sm text-muted-foreground">Loading map…</p>,
});

type RangePreset = "today" | "week" | "month" | "custom";

const PRESETS: { key: RangePreset; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "custom", label: "Custom" },
];

/** Local calendar date as YYYY-MM-DD (matches what <input type=date> yields). */
function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Resolve a preset to an inclusive [from,to] date range (to-date). */
function presetRange(preset: RangePreset): { from: string; to: string } {
  const now = new Date();
  const today = toYMD(now);
  if (preset === "week") {
    const d = new Date(now);
    const mondayOffset = (d.getDay() + 6) % 7; // week starts Monday
    d.setDate(d.getDate() - mondayOffset);
    return { from: toYMD(d), to: today };
  }
  if (preset === "month") {
    return { from: toYMD(new Date(now.getFullYear(), now.getMonth(), 1)), to: today };
  }
  // "today" (and the fallback)
  return { from: today, to: today };
}

/** Human caption for the active range, e.g. "Mar 1 – Mar 12, 2026". */
function rangeCaption(from: string, to: string): string {
  if (!from && !to) return "Last 30 days";
  const fmt = (s: string) =>
    s ? new Date(s + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "…";
  if (from && to && from === to) return fmt(from);
  return `${fmt(from)} – ${fmt(to)}`;
}

const DEVICE_META: Record<string, { label: string; icon: string }> = {
  desktop: { label: "Desktop", icon: "🖥️" },
  mobile: { label: "Mobile", icon: "📱" },
  tablet: { label: "Tablet", icon: "📟" },
  unknown: { label: "Unknown", icon: "❓" },
};

const inputCls =
  "rounded-lg border border-border bg-muted px-3 py-2 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/30 p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-bold text-foreground">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function VisitorsPanel() {
  const [preset, setPreset] = useState<RangePreset>("today");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [data, setData] = useState<VisitStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { from, to } = useMemo(
    () => (preset === "custom" ? { from: customFrom, to: customTo } : presetRange(preset)),
    [preset, customFrom, customTo],
  );

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    adminApi
      .visitStats(from || undefined, to || undefined)
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-xl border border-border bg-muted/40 p-0.5">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              onClick={() => setPreset(p.key)}
              aria-pressed={preset === p.key}
              className={
                "rounded-[0.6rem] px-3 py-1.5 text-xs font-medium transition-colors " +
                (preset === p.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground")
              }
            >
              {p.label}
            </button>
          ))}
        </div>

        {preset === "custom" && (
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              From
              <input type="date" value={customFrom} max={customTo || undefined} onChange={(e) => setCustomFrom(e.target.value)} className={inputCls} />
            </label>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              To
              <input type="date" value={customTo} min={customFrom || undefined} onChange={(e) => setCustomTo(e.target.value)} className={inputCls} />
            </label>
          </div>
        )}

        <span className="ml-auto text-xs text-muted-foreground">{rangeCaption(from, to)}</span>
      </div>

      {loading && <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>}
      {error && (
        <div className="py-8 text-center text-sm">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button onClick={load} className="btn-ghost mt-3 px-4 py-2 text-xs">Retry</button>
        </div>
      )}

      {!loading && !error && data && <VisitorsReport data={data} />}
      <OwnBrowsersCard onChange={load} />
    </div>
  );
}

/**
 * What one range's numbers look like. Pure: the panel above fetches, this
 * draws, so a test can render it with the data that broke it.
 *
 * Every grid here sets its base column count (grid-cols-1 is a minmax(0, 1fr)
 * track). Without one a phone gets a single implicit auto column, which is at
 * least as wide as the longest line it holds: one long blog path in Top pages
 * made the whole tab 624 px wide on a 390 px phone.
 */
export function VisitorsReport({ data }: { data: VisitStats }) {
  const daily = data.daily ?? [];
  const topPaths = data.top_paths ?? [];
  const byCountry = data.by_country ?? [];
  const byDevice = data.by_device ?? [];
  // Furthest first, so the card reads as a funnel top to bottom rather than by volume.
  const demoFunnel = [...(data.demo_drop_off ?? [])].reverse();
  const demoClicks = data.demo_clicks ?? 0;
  const checkoutFunnel = data.checkout_funnel ?? [];
  const freeFunnel = data.free_funnel ?? [];
  const maxDay = daily.reduce((m, d) => Math.max(m, d.views), 0) || 1;
  const countryTotal = byCountry.reduce((s, c) => s + c.views, 0) || 1;
  const deviceTotal = byDevice.reduce((s, d) => s + d.views, 0) || 1;

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Total views" value={data.total_views.toLocaleString()} />
        <StatCard label="Unique visitors" value={data.unique_visitors.toLocaleString()} />
        <StatCard
          label="Views / visitor"
          value={data.unique_visitors ? (data.total_views / data.unique_visitors).toFixed(1) : "0"}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-muted/30 p-5">
          <p className="mb-3 text-sm font-semibold text-foreground">Daily traffic</p>
          {daily.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No visits in this range.</p>
          ) : (
            <div className="space-y-1.5">
              {daily.map((d) => (
                <div key={d.date} className="flex items-center gap-2 text-xs">
                  <span className="w-20 flex-shrink-0 text-muted-foreground">{d.date.slice(5)}</span>
                  <div className="h-4 flex-1 overflow-hidden rounded bg-muted">
                    <div className="h-full rounded bg-gradient-to-r from-brand to-brand-light" style={{ width: `${(d.views / maxDay) * 100}%` }} />
                  </div>
                  <span className="w-16 flex-shrink-0 text-right text-muted-foreground">{d.views} / {d.uniques}u</span>
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-[10px] text-muted-foreground">views / unique visitors per day</p>
        </div>

        <div className="rounded-2xl border border-border bg-muted/30 p-5">
          <p className="mb-3 text-sm font-semibold text-foreground">Top pages</p>
          {topPaths.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
          ) : (
            <div className="space-y-2">
              {topPaths.map((p) => (
                <div key={p.path} className="flex items-center justify-between gap-2 text-sm">
                  <span className="truncate font-mono text-xs text-foreground/80" title={p.path || "/"}>{p.path || "/"}</span>
                  <span className="flex-shrink-0 text-muted-foreground">{p.views}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Where demo visitors got to.
          
          This is the question the rest of this panel cannot answer. Pageviews
          stop at this domain, so for a long time the only thing anybody could
          say about a demo visitor was that they clicked and did not come back.
          These rows are the same people, followed across. */}
      <FunnelCard
        title="How far demo visitors got"
        total={demoClicks}
        totalLabel={`${demoClicks} clicked through`}
        caption="Everyone who clicked a demo link in this window, counted once, at the furthest point they reached."
        empty="Nobody clicked through to the demo in this range."
        stops={demoFunnel}
      />

      {/* The step after the demo: where buyers stop between the buy page
          and paying. Each step counts distinct visitors, so a visitor who
          closed the window and then paid appears in both. */}
      <FunnelCard
        title="How far buyers got"
        total={checkoutFunnel[0]?.visitors ?? 0}
        totalLabel={`${checkoutFunnel[0]?.visitors ?? 0} reached the buy page`}
        caption="Distinct visitors at each step of the checkout in this window."
        empty="Nobody reached the buy page in this range."
        stops={checkoutFunnel}
      />

      {/* The free plan, beside the checkout: a claim is a team that
          installs before anyone pays. */}
      <FunnelCard
        title="The free plan"
        total={freeFunnel[0]?.visitors ?? 0}
        totalLabel={`${freeFunnel[0]?.visitors ?? 0} opened the free plan`}
        caption="Distinct visitors who opened /free, and who took a key there by email or on the spot, in this window."
        empty="Nobody opened the free plan in this range."
        stops={freeFunnel.slice(0, 3)}
      />
      {/* What follows the page counts something else (a key's command runs on
          a server, which nothing connects to a browser): each stands by its own
          name beside the page's funnel, not as a share of it. */}
      {freeFunnel.slice(3).map((stop) => (
        <p key={stop.step} className="mt-2 px-1 text-xs text-muted-foreground first-letter:uppercase">
          {stop.step}: <span className="font-medium text-foreground">{stop.visitors}</span>
        </p>
      ))}

      {/* Devices */}
      <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5">
        <p className="mb-3 text-sm font-semibold text-foreground">Devices</p>
        {byDevice.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">No data.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {byDevice.map((d) => {
              const meta = DEVICE_META[d.device] ?? DEVICE_META.unknown;
              const pct = Math.round((d.views / deviceTotal) * 100);
              return (
                <div key={d.device} className="rounded-xl border border-border bg-muted/20 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      <span className="mr-1.5">{meta.icon}</span>{meta.label}
                    </span>
                    <span className="text-xs text-muted-foreground">{pct}%</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded bg-muted">
                    <div className="h-full rounded bg-gradient-to-r from-brand to-brand-light" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{d.views.toLocaleString()} views · {d.uniques.toLocaleString()} visitors</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Geography */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-muted/30 p-5 lg:col-span-2">
          <p className="mb-3 text-sm font-semibold text-foreground">Where your visitors are</p>
          {byCountry.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No geographic data yet. Country is read from the CDN geo header - it populates once the backend is behind a geo-aware proxy (e.g. Cloudflare).
            </p>
          ) : (
            // The map's code is the one chunk this page fetches after it loads;
            // if a deploy took it away, the numbers around it still show.
            <PanelBoundary name="map">
              <VisitorMap data={byCountry} />
            </PanelBoundary>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-muted/30 p-5">
          <p className="mb-3 text-sm font-semibold text-foreground">Top countries</p>
          {byCountry.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No data.</p>
          ) : (
            <div className="max-h-[380px] space-y-1.5 overflow-y-auto pr-1">
              {byCountry.map((c) => {
                const pct = Math.round((c.views / countryTotal) * 100);
                return (
                  <div key={c.code} className="flex items-center gap-2 text-sm">
                    <span className="w-6 flex-shrink-0 text-base">{countryFlag(c.code)}</span>
                    <span className="w-28 flex-shrink-0 truncate text-foreground/80">{countryName(c.code)}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded bg-muted">
                      <div className="h-full rounded bg-gradient-to-r from-brand to-brand-light" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-10 flex-shrink-0 text-right text-xs text-muted-foreground">{c.views}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/** One funnel: each step with its share of the total, as a bar. */
function FunnelCard({ title, total, totalLabel, caption, empty, stops }: {
  title: string;
  total: number;
  totalLabel: string;
  caption: string;
  empty: string;
  stops: FunnelStop[];
}) {
  return (
    <div className="mt-6 rounded-2xl border border-border bg-muted/30 p-5">
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <span className="text-xs text-muted-foreground">{totalLabel}</span>
      </div>
      <p className="mb-3 text-[11px] text-muted-foreground">{caption}</p>
      {total === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="space-y-2">
          {stops.map((stop) => {
            const pct = total > 0 ? Math.round((stop.visitors / total) * 100) : 0;
            return (
              // On a phone the step takes its own line, so the bar keeps room;
              // from sm up it is the 14rem | bar | count row it always was. The
              // count column is at least 5rem in both, so the bars line up.
              <div
                key={stop.step}
                className="grid grid-cols-[minmax(0,1fr)_minmax(5rem,auto)] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[14rem_minmax(0,1fr)_minmax(5rem,auto)]"
              >
                <span className="col-span-2 text-foreground/80 sm:col-span-1">{stop.step}</span>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-foreground/30" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-right tabular-nums text-muted-foreground">
                  {stop.visitors} · {pct}%
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
