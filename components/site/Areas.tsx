import type { ComponentType, SVGProps } from "react";
import { AREA, AREAS, type Area } from "@/lib/areas";
import { BoardGlyph, CalendarGlyph, ChatGlyph, DocGlyph, SparkGlyph, TableGlyph, VideoGlyph } from "@/components/site/Glyphs";
import { Tile, type TileShape, type TileSize } from "@/components/ui/graphics/Tile";

/**
 * The areas as the site draws them (design v3.1): each area's glyph, and its
 * tile, the glyph in the area's strong cut on its tint. The hue is never
 * chosen here: it is the area's, from lib/areas.ts (lib/areas.test.ts).
 */
export const AREA_GLYPH: Record<Area, ComponentType<SVGProps<SVGSVGElement>>> = {
  chat: ChatGlyph,
  calls: VideoGlyph,
  docs: DocGlyph,
  projects: BoardGlyph,
  calendar: CalendarGlyph,
  tables: TableGlyph,
  agents: SparkGlyph,
};

/** An area's tile. Decorative: it sits beside the area's name. `raised` for one that stands on its area's tint. */
export function AreaTile({ area, size = "sm", raised = false, shape, className }: { area: Area; size?: TileSize; raised?: boolean; shape?: TileShape; className?: string }) {
  const Glyph = AREA_GLYPH[area];
  return (
    <Tile hue={AREA[area].hue} size={size} surface={raised ? "raised" : "tint"} shape={shape} className={className}>
      <Glyph />
    </Tile>
  );
}

/**
 * Every area, as one row of tiles (v3.1): what a plan holds, in the colours
 * the rest of the site gives each area. Every plan has all seven (company
 * controls are the licence's, and are no area), so the row says "all of
 * OneCamp" without a list. Read as one sentence by a screen reader.
 */
export function AreaRow({ className = "" }: { className?: string }) {
  return (
    <p className={`m-0 flex flex-wrap items-center gap-1.5 ${className}`}>
      <span className="sr-only">Includes chat, calls, docs, projects, calendar, tables and agents.</span>
      {AREAS.map((a) => (
        <AreaTile key={a} area={a} />
      ))}
    </p>
  );
}

/**
 * The hero's key to the colours (the December refresh): the seven areas, each
 * a pill with its tile and its name, in one centred row under the ways in.
 * Seen here first, each hue is then the same area all the way down the page:
 * the tour's tabs, the box's panels and the footer's flag.
 *
 * It is a key, not a menu, so it answers no pointer: nothing in it opens
 * anything, and nothing under the pointer pretends to. The pills land once
 * as the page opens (.hero-land, components/site/showcase/hero.css): each
 * drops a few pixels with a slight tilt, 60 ms after the one before, and
 * under reduced motion only fades in.
 *
 * From sm; a phone's first screen is the headline and the product, and the
 * tour's tabs carry the colours there. The caller sets when it shows (its
 * display: flex), so no two display classes meet here.
 */
export function AreaLegend({ className = "" }: { className?: string }) {
  return (
    <ul aria-label="What is in OneCamp" className={`hero-land m-0 list-none flex-wrap justify-center gap-2 p-0 ${className}`}>
      {AREAS.map((a) => (
        <li key={a} className="inline-flex h-9 items-center gap-2 rounded-pill bg-card pl-1 pr-3.5 text-small font-[510] text-foreground shadow-e1">
          <AreaTile area={a} shape="round" />
          {AREA[a].label}
        </li>
      ))}
    </ul>
  );
}
