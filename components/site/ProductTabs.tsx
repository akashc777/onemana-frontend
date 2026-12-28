"use client";

import { rovingIndex } from "@/lib/roving";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Area } from "@/lib/areas";
import { site } from "@/lib/site";
import type { LaterTourId, TourId } from "@/components/site/showcase/tour";
import { TourScene } from "@/components/site/showcase/TourScene";
import { LATER_SCENES, whenIdle, type ScenePair } from "@/components/site/showcase/tourLater";
// The later surfaces' own styles still come with the page, as they did when
// the surfaces did: only their markup and code wait (tourLater.ts). Left to
// the surfaces' chunks, each stylesheet would be added to the page when its
// surface arrives, after the others, which changes the cascade's order.
import "@/components/site/showcase/board.css";
import "@/components/site/showcase/calendar.css";
import "@/components/site/showcase/palette.css";

/**
 * The product, one area at a time (site.md H4, design v3.1): a row of tabs,
 * each the area's tile and name, the surface's own title and one sentence,
 * and the surface itself on a stage in its area's hue: OneCamp drawn by its
 * own components (components/site/showcase), playing one moment when it is
 * chosen and seen.
 *
 * Each surface wears its area's hue from the tab's tile to the stage, the
 * hue lib/areas.ts gives that area everywhere, in the areas' order (Docs
 * dusk, Projects moss, Calendar sun, Chat sky, then the agent's indigo for
 * Agents and for Ask, which is OneCamp AI answering, side by side at the end
 * as one area). Docs leads rather than Chat because the hero is already a
 * channel, and the first surface is the one drawn with the page.
 *
 * Two rules carried over from the showcase this replaced, and
 * app/landingDiet.test.ts holds them: it never advances on its own (a
 * surface changing while you read it is a carousel), and only the chosen
 * panel is in the page, so four hidden panels are not in the tab order or
 * the HTML. Choosing a tab cross-fades the stage to the new surface, whose
 * parts arrive in a short stagger (SceneDirector); under reduced motion it
 * simply shows.
 *
 * Only the first surface comes with the page, drawn on the server (`first`).
 * The others are fetched once the tour is near the screen and the browser is
 * idle, or as soon as a reader points at or focuses a tab (tourLater.ts).
 * A surface chosen before it has arrived takes the stage when it does; until
 * then the stage keeps the scene it has, so nothing on the page moves.
 */
type Tab = {
  id: TourId;
  /** The area the surface belongs to: its hue, and its drawer's paint. */
  area: Area;
  label: string;
  /** Paint of its own, where the tab is one part of its area: Ask takes the box's dark plate. */
  paint?: "plate";
  title: string;
  text: string;
  place: string;
};

export const TABS: Tab[] = [
  {
    id: "docs",
    area: "docs",
    label: "Docs",
    title: "Write together",
    text: "Everyone's cursor on the page. Tasks and channels link straight to the doc.",
    place: "docs",
  },
  {
    id: "tasks",
    area: "projects",
    label: "Projects",
    title: "Boards, lists and timelines",
    text: "Every project's work in one place, beside the conversation about it.",
    place: "board",
  },
  {
    id: "calendar",
    area: "calendar",
    label: "Calendar",
    title: "One calendar for the work",
    text: "Due dates and events together, two-way Google sync, and booking pages for people outside.",
    place: "1",
  },
  {
    id: "chat",
    area: "chat",
    label: "Chat",
    title: "Channels, threads and calls",
    text: "Direct messages, mentions, files and check-ins, and a video call from any channel on your own server.",
    place: "engineering",
  },
  {
    id: "agents",
    area: "agents",
    label: "Agents",
    title: "Agents that can't overstep",
    text: "An agent can do only what its person can, and you see everything it did or was stopped from doing.",
    place: "drill",
  },
  {
    id: "ask",
    area: "agents",
    label: "Ask",
    paint: "plate",
    title: "Search, or ask",
    text: "One box for every message, doc and task. Ask, and OneCamp AI answers only from what you can open.",
    place: "engineering",
  },
];

// One fetch per surface for the page's life; a failed one (offline) is
// forgotten, so reaching for the tab again tries again.
const arriving = new Map<LaterTourId, Promise<ScenePair>>();
function fetchScene(id: LaterTourId): Promise<ScenePair> {
  let scene = arriving.get(id);
  if (!scene) {
    scene = LATER_SCENES[id]();
    arriving.set(id, scene);
    scene.catch(() => arriving.delete(id));
  }
  return scene;
}

export function ProductTabs({ first }: { first: ReactNode }) {
  const [active, setActive] = useState(0);
  // Whether the reader has chosen a surface: from then on a new surface's
  // parts arrive in a stagger. The page's first surface is drawn as it is.
  const [chosen, setChosen] = useState(false);
  // The surfaces after the first, as they arrive.
  const [later, setLater] = useState<Partial<Record<LaterTourId, ScenePair>>>({});
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const root = useRef<HTMLDivElement>(null);

  const want = useCallback((id: TourId) => {
    if (id === "docs") return;
    fetchScene(id).then(
      (scene) => setLater((had) => (had[id] ? had : { ...had, [id]: scene })),
      () => {},
    );
  }, []);

  // Near the screen (or at once, without IntersectionObserver), the rest are
  // fetched when the browser is next idle.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let cancel = () => {};
    const fetchAll = () => TABS.forEach((t) => want(t.id));
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([e]) => {
              if (!e?.isIntersecting) return;
              io?.disconnect();
              cancel = whenIdle(fetchAll);
            },
            { rootMargin: "400px 0px" },
          );
    if (io) io.observe(el);
    else cancel = whenIdle(fetchAll);
    return () => {
      io?.disconnect();
      cancel();
    };
  }, [want]);

  // The surface on the stage: the chosen one once it is here, until then the
  // one before it.
  const ready = (i: number) => {
    const id = TABS[i].id;
    return id === "docs" || later[id] !== undefined;
  };
  const [shown, setShown] = useState(0);
  if (shown !== active && ready(active)) setShown(active);

  const choose = (i: number) => {
    want(TABS[i].id);
    setActive(i);
    setChosen(true);
  };

  const move = (to: number) => {
    const next = (to + TABS.length) % TABS.length;
    choose(next);
    refs.current[next]?.focus();
  };

  // The one rule for a group that is one Tab stop (lib/roving).
  const onKeyDown = (e: KeyboardEvent) => {
    const to = rovingIndex(e.key, active, TABS.length);
    if (to === null) return;
    e.preventDefault();
    move(to);
  };

  const tab = TABS[active];
  const onStage = TABS[shown];
  const scene = onStage.id === "docs" ? undefined : later[onStage.id];

  return (
    <div ref={root} className="hm-tour" data-area={tab.paint ?? tab.area}>
      {/* The band's paint: the new colour is drawn across the old one. */}
      <span key={tab.id} aria-hidden="true" className="hm-wipe pointer-events-none" data-run={chosen ? "" : undefined} />
      <div className="container-x">
        <h2 className="hm-h2">Chat, docs, projects, calendar and agents in one app</h2>
        <div className="hm-cabinet" role="tablist" aria-label="Parts of OneCamp" aria-orientation="vertical" onKeyDown={onKeyDown}>
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              data-area={t.paint ?? t.area}
              aria-selected={i === active}
              aria-controls={`panel-${t.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              onPointerEnter={() => want(t.id)}
              onFocus={() => want(t.id)}
              className="hm-drawer min-h-12"
            >
              {t.label}
              <span aria-hidden="true" className="hm-hole" />
            </button>
          ))}
        </div>
        {/* Only the chosen panel renders, the one at TABS[active]. */}
        <div id={`panel-${tab.id}`} role="tabpanel" aria-labelledby={`tab-${tab.id}`} aria-busy={shown !== active ? true : undefined} className="hm-out">
          <div key={onStage.id} className="hm-slide" data-run={chosen ? "" : undefined} data-sc-entering={chosen ? "" : undefined}>
            {scene ? <TourScene desktop={scene.desktop} phone={scene.phone} /> : first}
          </div>
          <p className="hm-line">
            {tab.text}{" "}
            <a href={site.demoUrlTo(tab.place)} target="_blank" rel="noreferrer" className="tap-target whitespace-nowrap">
              Open it in the live demo
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
