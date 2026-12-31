"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Copying a value somebody pastes somewhere else (a licence key, an install
 * command), and what the button says afterwards.
 *
 * ONE COPY, BECAUSE THE FAILURE MATTERS. The clipboard can refuse: an http
 * page, a browser that blocks it, a permission declined. /free's Copy caught
 * the refusal and said nothing, so its button went on reading "Copy" and a
 * paste into the server's shell gave whatever the clipboard held before. The
 * account page's copy said "Select it". Both buttons copy through here now,
 * and both say so when it did not work.
 */
export type CopyState = "" | "copied" | "failed";

/** Writes text to the clipboard: "copied", or "failed" where it cannot be written. */
export async function copyText(text: string): Promise<Exclude<CopyState, "">> {
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

/**
 * Copies text that is still being fetched, as /free's command is until its key
 * is made. Safari lets a page write to the clipboard only inside the press
 * itself, and an answer that arrives a moment later is outside it, so the
 * write starts at once and is handed the promise. "" when the text never came:
 * nothing was there to copy, and the caller knows why.
 */
export async function copyWhenReady(text: Promise<string>): Promise<CopyState> {
  if (typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function") {
    const blob = text.then((t) => new Blob([t], { type: "text/plain" }));
    blob.catch(() => {});
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      return "copied";
    } catch {
      /* refused, or a browser that takes no promise: the plain way below */
    }
  }
  try {
    return await copyText(await text);
  } catch {
    return "";
  }
}

/** The last copy's outcome, back to "" after a moment, and the copy itself, which answers with the outcome too. */
export function useCopy(ms = 1600): [CopyState, (text: string | Promise<string>) => Promise<CopyState>] {
  const [state, setState] = useState<CopyState>("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(
    async (text: string | Promise<string>) => {
      const outcome = typeof text === "string" ? await copyText(text) : await copyWhenReady(text);
      setState(outcome);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setState(""), ms);
      return outcome;
    },
    [ms],
  );
  return [state, copy];
}
