import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

/** A form field's label: 13/510 in ink, over the field (site.md S10). */
export const FIELD_LABEL = "mb-1.5 block text-caption font-[510] text-foreground";
/** The line under a field. */
export const FIELD_HINT = "mt-1 block text-caption text-muted-foreground";

/**
 * The mark beside a required field's label, in ink-3: in danger red at rest
 * it read as an error before there was one (storefront audit K4). The field
 * says it is required itself (required, aria-required), so the mark is for
 * the eye.
 */
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-faint">
      *
    </span>
  );
}

/**
 * A labelled field: the label over the control, an optional line under it.
 * The control sits inside the <label>, so a click on the words focuses it.
 * A select draws its own label (components/ui/Select.tsx), because a
 * combobox is named by its label's id, not by an enclosing <label>.
 */
export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  /** What a refused submit says about this field, drawn under it; the control points at `id` with aria-describedby. */
  error?: { id: string; text: string } | null;
  children: ReactNode;
}) {
  // While there is an error it takes the hint's place, right under the
  // field: its words carry the hint's reason, so the field says it once. It
  // sits outside the <label>, so it describes the field without becoming part
  // of its name. The wrapper is always drawn, so the control keeps its place
  // (and its focus) as an error comes and goes.
  return (
    <div>
      <label className="block">
        <span className={FIELD_LABEL}>
          {label} {required && <RequiredMark />}
        </span>
        {children}
        {hint && !error && <span className={FIELD_HINT}>{hint}</span>}
      </label>
      {error && <FieldError id={error.id}>{error.text}</FieldError>}
    </div>
  );
}

/**
 * A refused submit's words about one field, directly under it in the danger
 * ink with the alert mark (more than colour), the one look every field's error
 * has. Not an alert, nor in a live region: focus moves to the field, and the
 * field reads it out as its description, once.
 */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <span id={id} className="mt-1.5 flex gap-1.5 text-caption text-danger-ink">
      <Icon name="alert" size={14} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </span>
  );
}
