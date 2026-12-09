"use client";

import { useEffect, useRef, useState } from "react";
import { WORKSPACE_ZONE, checkSlug, slugFromInput, slugVerdict, type SlugVerdict } from "@/lib/workspaceAddress";

// The address a Cloud workspace will have, checked as it is typed.
//
// A taken name is said here, before the payment window opens, and not after
// paying. Each keystroke cancels the check before it, so a slow answer for an
// old spelling can never overwrite the answer for what is in the field now.

const CHECK_DELAY_MS = 350;

export function WorkspaceAddressField({
  value,
  onChange,
  onVerdict,
  inputClassName,
  refused = false,
  errorId,
}: {
  value: string;
  onChange: (slug: string) => void;
  /** The verdict for what is in the field now, or null while it is unknown. */
  onVerdict: (v: SlugVerdict | null) => void;
  inputClassName: string;
  /**
   * A submit was refused because of this address: the field shakes once. The
   * live check alone only marks it, with the ring and its words.
   */
  refused?: boolean;
  /**
   * The id of a refused submit's words about this address, drawn under it by
   * its Field (components/ui/Field.tsx) as every field's error is, until the
   * address changes. While they are shown the field points at them, and its
   * own line steps aside, so the error is said once.
   */
  errorId?: string;
}) {
  const [verdict, setVerdict] = useState<SlugVerdict | null>(null);
  const [checking, setChecking] = useState(false);
  // Kept in a ref so the effect below does not re-run when the parent passes a
  // new function on every render.
  const report = useRef(onVerdict);
  report.current = onVerdict;

  useEffect(() => {
    setVerdict(null);
    report.current(null);
    if (value.length < 3) {
      setChecking(false);
      return;
    }
    const ctl = new AbortController();
    setChecking(true);
    const t = window.setTimeout(() => {
      checkSlug(value, ctl.signal)
        .then((c) => {
          const v = slugVerdict(c);
          setVerdict(v);
          report.current(v);
        })
        .catch(() => {
          // Aborted by the next keystroke, or the network: neither is a verdict.
        })
        .finally(() => {
          if (!ctl.signal.aborted) setChecking(false);
        });
    }, CHECK_DELAY_MS);
    return () => {
      ctl.abort();
      window.clearTimeout(t);
    };
  }, [value]);

  const tone = verdict?.tone === "ok"
      ? "text-success-ink"
      : verdict?.tone === "bad"
        ? "text-danger-ink"
        : "text-muted-foreground";

  return (
    <div>
      <div className="flex items-center gap-2">
        <input
          id="workspace-address"
          value={value}
          onChange={(e) => onChange(slugFromInput(e.target.value))}
          className={inputClassName}
          placeholder="your-company"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={errorId ?? "workspace-address-status"}
          aria-invalid={refused || Boolean(errorId) || verdict?.tone === "bad" || undefined}
          data-shake={refused || undefined}
        />
        <span className="shrink-0 text-small text-muted-foreground">.{WORKSPACE_ZONE}</span>
      </div>
      {/* Always drawn, so a check's words are announced as they come; empty
          while a refused submit's error is shown in its place. */}
      <span id="workspace-address-status" role="status" className={errorId ? "sr-only" : `mt-1 block text-caption ${tone}`}>
        {errorId
          ? ""
          : checking
            ? "Checking…"
            : verdict
              ? verdict.text
              : value.length > 0 && value.length < 3
                ? "At least 3 letters or numbers."
                : "Letters, numbers and hyphens. This is where your team signs in."}
      </span>
    </div>
  );
}
