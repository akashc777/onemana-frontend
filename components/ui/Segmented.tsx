"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import type { CampHue } from "@/lib/campHue";
import { ix, type InteractiveKind } from "@/lib/interactive";
import { rovingIndex } from "@/lib/roving";

/** The segments' track: the tray, a pill, 2 px in, in equal columns. */
const TRACK = "relative auto-cols-fr grid-flow-col rounded-pill bg-tray p-0.5";
/** A segment: a pill over the thumb. */
const SEGMENT = "relative rounded-pill";

/**
 * The site's one choice of one: a radiogroup that is one Tab stop. The arrows
 * move and choose and wrap round, Home and End jump (lib/roving.ts), and only
 * the chosen option is in the Tab order. Every option is drawn by the
 * interaction layer: a segment ("tab") or a choice card ("chip", a tint and a
 * ring when chosen), with the hover, the press and the focus ring of its
 * kind. The plan, the billing, the AI choice, the Cloud size and the phone's
 * theme all choose through it.
 *
 * Segments sit on one pill track on the tray, a step of ground with no ring,
 * in equal columns; a raised pill thumb slides under the chosen one by
 * transform, in 280 ms on the one curve, and not at all under reduced motion.
 * In dark a card is three levels off the tray, so there the thumb is line-3
 * laid over it, the ladder's clearest step.
 * Equal columns place it without measuring, so the server draws it where it
 * belongs. `className` lays the track out (grid or inline-grid, its margin
 * and type); `itemClass` gives an option its height, padding and type, never
 * its shape or its states. `option` draws an option's content.
 */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  option,
  className = "",
  itemClass = "",
  kind = "tab",
  hue,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  option: (value: T, on: boolean) => ReactNode;
  className?: string;
  itemClass?: string | ((value: T, on: boolean) => string);
  kind?: Extract<InteractiveKind, "tab" | "chip">;
  /** An option's camp hue, for its tint and its mark. */
  hue?: (value: T) => CampHue | undefined;
}) {
  const segments = kind === "tab";
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = options.indexOf(value);
  const onKeyDown = (e: KeyboardEvent) => {
    const to = rovingIndex(e.key, Math.max(at, 0), options.length);
    if (to === null) return;
    e.preventDefault();
    onChange(options[to]!);
    refs.current[to]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={segments ? `${TRACK} ${className}` : className}>
      {segments && at >= 0 && (
        <span
          aria-hidden="true"
          data-segment-thumb=""
          className="pointer-events-none absolute inset-y-0.5 left-0.5 rounded-pill bg-card shadow-e1 transition-transform duration-lift ease-out motion-reduce:transition-none dark:bg-line-3"
          style={{ width: `calc((100% - 4px) / ${options.length})`, transform: `translateX(${at * 100}%)` }}
        />
      )}
      {options.map((o, i) => {
        const on = i === at;
        const shape = typeof itemClass === "function" ? itemClass(o, on) : itemClass;
        return (
          <button
            key={o}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on || (at < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(o)}
            {...ix(kind, { hue: hue?.(o) })}
            data-thumb={segments || undefined}
            className={segments ? `${SEGMENT} ${shape}` : shape}
          >
            {option(o, on)}
          </button>
        );
      })}
    </div>
  );
}
