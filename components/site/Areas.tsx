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
