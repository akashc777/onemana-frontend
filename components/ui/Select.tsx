"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/icons";
import { FIELD_HINT, FIELD_LABEL, RequiredMark } from "@/components/ui/Field";
import { closedState, optionId, selectKey, type SelectState } from "@/lib/selectKeys";
import { ix } from "@/lib/interactive";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  /** The field's visible name ("Country"). It names the combobox; nothing else does. */
  label: string;
  /** A line under the field, read after its name and value. */
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * The site's one select: a select-only combobox (WAI-ARIA APG), drawn as a
 * field (ui-field) with its list on the overlay surface.
 *
 * A screen reader hears the field's label as its name and the chosen option as
 * its value ("Country, combo box, India, collapsed"), and every option the
 * keys move to, through aria-activedescendant: focus never leaves the field.
 * The country on /buy sets GST and the currency's wording, so a buyer must be
 * able to confirm it (storefront audit K5: the old trigger's aria-label hid
 * the value, and arrowing said nothing).
 *
 * The keys are lib/selectKeys.ts (a native select's: arrows, Home, End, Page
 * Up and Down, type-ahead, Enter, Escape, and Tab chooses and moves on).
 * A tap or click outside closes the list and keeps the value. Options are 48
 * px tall under a finger, as a phone menu's rows are.
 *
 * ON A PHONE (below 640 px) it opens a sheet from the bottom edge instead, as
 * every overlay there does: the field's name at the top, a search field under
 * it (16 px, so iOS does not zoom the page), and the options that match what
 * is typed. The checkout's country list is about 250 names; a thumb scrolling
 * a small list under the field, with no way to type "Ind", was the phone's way
 * to choose one.
 */
export function Select({ label, hint, value, onChange, options, placeholder = "Select…", required, disabled, className = "" }: SelectProps) {
  const [state, setState] = useState<SelectState>(closedState);
  const phone = useNarrow();
  const [sheet, setSheet] = useState(false);
  const comboRef = useRef<HTMLDivElement>(null);
  const live = useRef(state);
  live.current = state;
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const base = useId().replace(/:/g, "");
  const labelId = `${base}-label`;
  const listId = `${base}-list`;
  const hintId = `${base}-hint`;

  const chosen = options.findIndex((o) => o.value === value);
  const selected = chosen >= 0 ? options[chosen] : undefined;
  const labels = options.map((o) => o.label);

  const choose = useCallback(
    (i: number) => {
      const opt = options[i];
      if (opt && opt.value !== value) onChange(opt.value);
    },
    [options, value, onChange],
  );

  // A press anywhere outside closes the list and keeps the value.
  useEffect(() => {
    if (!state.open) return;
    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setState(closedState());
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [state.open]);

  // The option under the keys stays in view; on opening, the chosen one is centred.
  const opened = useRef(false);
  useEffect(() => {
    if (!state.open) {
      opened.current = false;
      return;
    }
    const el = listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(listId, state.active))}`);
    el?.scrollIntoView({ block: opened.current ? "nearest" : "center" });
    opened.current = true;
  }, [state.open, state.active, listId]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    // On a phone, the keys that open the list open the sheet.
    if (phone && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setSheet(true);
      return;
    }
    const r = selectKey(live.current, { key: e.key, altKey: e.altKey, now: Date.now() }, labels, chosen);
    if (r.handled) e.preventDefault();
    if (r.commit !== undefined) choose(r.commit);
    setState(r.state);
  };

  const toggle = () => {
    if (disabled) return;
    if (phone) {
      setSheet(true);
      return;
    }
    setState(live.current.open ? closedState() : { open: true, active: chosen >= 0 ? chosen : 0, typed: "", typedAt: 0 });
  };

  const open = state.open && options.length > 0;
  return (
    <div className={className}>
      <span id={labelId} className={FIELD_LABEL}>
        {label} {required && <RequiredMark />}
      </span>
      <div ref={rootRef} className="relative">
        <div
          ref={comboRef}
          {...comboboxAria({ open: open || sheet, active: state.active, labelId, listId, hintId: hint ? hintId : undefined, required, disabled, popup: phone ? "dialog" : "listbox" })}
          onClick={toggle}
          onKeyDown={onKeyDown}
          // Focus leaving any other way (another window, a script) closes the
          // list too; Tab has already chosen in onKeyDown.
          onBlur={() => live.current.open && setState(closedState())}
          className="ui-field cursor-pointer select-none items-center justify-between gap-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-70"
        >
          <span className={`truncate ${selected ? "text-foreground" : "text-faint"}`}>{selected ? selected.label : placeholder}</span>
          <Icon name="chevron-down" className={`shrink-0 text-muted-foreground transition-transform duration-pop ${open ? "rotate-180" : ""}`} />
        </div>

        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          tabIndex={-1}
          hidden={!open}
          // A press on an option must not take focus from the combobox.
          onMouseDown={(e) => e.preventDefault()}
          className="absolute z-50 mt-1 max-h-[min(20rem,50vh)] w-full animate-popover-in overflow-auto overscroll-contain rounded-xl bg-pop p-1.5 shadow-e3"
        >
          {open && (
            <SelectOptions
              listId={listId}
              options={options}
              chosen={chosen}
              active={state.active}
              onActive={(i) => setState((s) => (s.active === i ? s : { ...s, active: i }))}
              onPick={(i) => {
                choose(i);
                setState(closedState());
              }}
            />
          )}
        </ul>
      </div>
      {hint && (
        <span id={hintId} className={FIELD_HINT}>
          {hint}
        </span>
      )}
      {sheet && (
        <SelectSheet
          label={label}
          options={options}
          chosen={chosen}
          onPick={(i) => {
            choose(i);
            setSheet(false);
          }}
          onClose={() => setSheet(false)}
          returnTo={comboRef}
        />
      )}
    </div>
  );
}

/** Below 640 px, as the site's other sheets (ConfirmSheet) are; false on the server. */
const NARROW = "(max-width: 639.98px)";
function useNarrow(): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(NARROW);
    setNarrow(mq.matches);
    const on = (e: MediaQueryListEvent) => setNarrow(e.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return narrow;
}

/** A label as a search compares it: lower case, accents off ("Côte" is "cote"). */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * The options that match what was typed, with their place in the whole list:
 * those whose name starts with it first, then those with a word that does,
 * then any that contain it, each in the list's own order.
 */
export function matchOptions(options: SelectOption[], query: string): { opt: SelectOption; at: number }[] {
  const q = fold(query.trim());
  const all = options.map((opt, at) => ({ opt, at }));
  if (!q) return all;
  const rank = ({ opt }: { opt: SelectOption }) => {
    const name = fold(opt.label);
    if (name.startsWith(q)) return 0;
    if (name.split(/[^a-z0-9]+/).some((w) => w.startsWith(q))) return 1;
    return name.includes(q) ? 2 : 3;
  };
  return all
    .map((o) => ({ o, r: rank(o) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r || a.o.at - b.o.at)
    .map(({ o }) => o);
}

/**
 * The phone's select: a sheet from the bottom edge (the site's drawer, as
 * ConfirmSheet is), named by the field, with the search pinned at the top and
 * the options scrolling under it, clear of the home indicator. It has no
 * footer: a tap on an option is the action, and closes it.
 *
 * The search is the sheet's combobox: the arrows move the option under the
 * keys (aria-activedescendant), Enter picks it, Escape and the backdrop close
 * and keep the value, and focus goes back to the field.
 */
function SelectSheet({
  label,
  options,
  chosen,
  onPick,
  onClose,
  returnTo,
}: {
  label: string;
  options: SelectOption[];
  chosen: number;
  onPick: (i: number) => void;
  onClose: () => void;
  returnTo: RefObject<HTMLElement>;
}) {
  const base = useId().replace(/:/g, "");
  const titleId = `${base}-title`;
  const listId = `${base}-list`;
  const [query, setQuery] = useState("");
  const shown = useMemo(() => matchOptions(options, query), [options, query]);
  const [active, setActive] = useState(() => Math.max(0, shown.findIndex((o) => o.at === chosen)));
  const search = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const page = document.body.style;
    const overflow = page.overflow;
    page.overflow = "hidden";
    search.current?.focus();
    const back = returnTo.current;
    return () => {
      page.overflow = overflow;
      back?.focus();
    };
  }, [returnTo]);

  // The option under the keys stays in view.
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(optionId(listId, active))}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId]);

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => Math.min(shown.length - 1, Math.max(0, a + step)));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = shown[active];
      if (hit) onPick(hit.at);
    }
  };

  // Escape closes the sheet wherever focus is inside it (the search or
  // Close), and Tab stays inside it, as in the site's other modal sheets.
  const panelKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    const stops = Array.from(panel.current?.querySelectorAll<HTMLElement>("button, input") ?? []);
    if (stops.length === 0) return;
    const first = stops[0]!;
    const last = stops[stops.length - 1]!;
    if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={panelKeys}
        // A fixed height, not one that follows the matches: the search stays
        // put as the buyer types, and the matches stay right under it, above
        // a keyboard that covers the page rather than resizing it.
        className="flex h-[85dvh] w-full animate-sheet-in flex-col rounded-t-2xl bg-pop text-foreground shadow-e3"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-4 pb-2 pt-3">
          <h2 id={titleId} className="text-body font-semibold">
            {label}
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} {...ix("icon")} className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground">
            <Icon name="close" />
          </button>
        </div>
        <div className="shrink-0 px-4 pb-3">
          <input
            ref={search}
            type="search"
            role="combobox"
            aria-label={`Search ${label.toLowerCase()}`}
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={shown[active] ? optionId(listId, active) : undefined}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
            placeholder="Search"
            autoComplete="off"
            enterKeyHint="go"
            className="ui-field [&::-webkit-search-cancel-button]:hidden"
          />
        </div>
        {/* Right under the search, not at the foot of the sheet. */}
        {shown.length === 0 && (
          <p role="status" className="shrink-0 px-7 pb-3 text-body text-muted-foreground">
            No match for &ldquo;{query.trim()}&rdquo;.
          </p>
        )}
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-labelledby={titleId}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SelectOptions
            touch
            listId={listId}
            options={shown.map((o) => o.opt)}
            chosen={shown.findIndex((o) => o.at === chosen)}
            active={active}
            onActive={setActive}
            onPick={(i) => onPick(shown[i]!.at)}
          />
        </ul>
      </div>
    </div>,
    document.body,
  );
}

/**
 * The combobox's own attributes: named by the label's id (never an
 * aria-label, which would hide the value), pointing at its list, and while
 * open at the option under the keys, which is how a screen reader hears each
 * option as the keys move without focus leaving the field.
 */
export function comboboxAria({
  open,
  active,
  labelId,
  listId,
  hintId,
  required,
  disabled,
  popup = "listbox",
}: {
  open: boolean;
  active: number;
  labelId: string;
  listId: string;
  hintId?: string;
  required?: boolean;
  disabled?: boolean;
  /** What it opens: its list, or on a phone the sheet holding a search and the list. */
  popup?: "listbox" | "dialog";
}) {
  return {
    role: "combobox",
    tabIndex: disabled ? -1 : 0,
    "aria-labelledby": labelId,
    "aria-controls": listId,
    "aria-expanded": open,
    "aria-haspopup": popup,
    "aria-activedescendant": open && active >= 0 ? optionId(listId, active) : undefined,
    "aria-describedby": hintId,
    "aria-required": required || undefined,
    "aria-disabled": disabled || undefined,
  } as const;
}

/**
 * The open list's options: each with the id the combobox points at, the
 * chosen one selected and ticked, the one under the keys or the pointer
 * highlighted (data-active). They are the interaction layer's items. In the
 * phone sheet (`touch`) each row is 48 px, a phone menu's, with 16 px words,
 * the search's size; the list under a field on a computer is a menu, padded
 * 6 px with 34 px rows.
 */
export function SelectOptions({
  touch = false,
  listId,
  options,
  chosen,
  active,
  onActive,
  onPick,
}: {
  touch?: boolean;
  listId: string;
  options: SelectOption[];
  chosen: number;
  active: number;
  onActive: (i: number) => void;
  onPick: (i: number) => void;
}) {
  return (
    <>
      {options.map((opt, i) => {
        const isChosen = i === chosen;
        const isActive = i === active;
        return (
          <li
            key={opt.value || `opt-${i}`}
            id={optionId(listId, i)}
            role="option"
            aria-selected={isChosen}
            data-active={isActive || undefined}
            onPointerMove={() => onActive(i)}
            onClick={() => onPick(i)}
            // The layer's item: the highlight is the accent's press tint
            // and the focus, with no ring.
            {...ix("item")}
            className={`flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-muted-foreground ${touch ? "min-h-12 text-body" : "min-h-[34px] text-small"}`}
          >
            <span className="truncate">{opt.label}</span>
            {isChosen && <Icon name="check" className="shrink-0 text-foreground" />}
          </li>
        );
      })}
    </>
  );
}
