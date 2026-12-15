import type { ReactNode } from "react";

interface PageHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Lands on the outer <section>, so it cannot take the bottom padding away (pageHeaderPadding.test.ts). */
  className?: string;
  /** The page's first actions, under the lead. */
  children?: ReactNode;
  /** A checkout's header: less space above and below. */
  compact?: boolean;
}

/**
 * The calm top: a page with no object of its own opens on one heading and one
 * line on plain paper, in the same face and the same place as the pages that
 * open on an object (objects/parts PageTop).
 */
export function PageHeader({ title, subtitle, className = "", children, compact = false }: PageHeaderProps) {
  return (
    <section className={`${compact ? "pt-10 sm:pt-14" : "pt-12 sm:pt-20"} ${className}`}>
      <div className={`container-x ${compact ? "pb-8" : "pb-12"}`}>
        <h1 className="ob-big ob-h1-calm">{title}</h1>
        {subtitle && <p className="ob-lead !max-w-[640px]">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
