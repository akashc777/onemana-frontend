import Link from "next/link";
import type { ReactNode } from "react";
import { footerLinks, site } from "@/lib/site";
import { Cable } from "@/components/site/objects/parts";
import { LogoRing } from "@/components/ui/v3";
import { Icon } from "@/components/ui/icons";

type FooterLink = { label: string; href: string; external?: boolean };

function FooterAnchor({ l, className }: { l: FooterLink; className: string }) {
  return l.external ? (
    <a href={l.href} target="_blank" rel="noreferrer" className={className}>
      {l.label}
    </a>
  ) : (
    <Link href={l.href} className={className}>
      {l.label}
    </Link>
  );
}

function Group({ title, links, wide = false, children }: { title: string; links: readonly FooterLink[]; wide?: boolean; children?: ReactNode }) {
  const row = "flex min-h-12 w-full items-center text-body text-muted-foreground transition-colors hover:text-foreground sm:min-h-0 sm:w-fit sm:text-caption";
  const list = (
    <ul className={`m-0 list-none p-0 pb-2 sm:mt-3 sm:pb-0 ${wide ? "sm:columns-2 sm:gap-x-6 [&>li]:break-inside-avoid sm:[&>li]:pb-2" : "sm:space-y-2"}`}>
      {links.map((l) => (
        <li key={l.label}>
          <FooterAnchor l={l} className={row} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      {/* A phone folds each group behind its name (48px), so the footer is
          about one screen, not two; from sm the columns stand open. */}
      <details className="group border-b border-border sm:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-body font-[590] text-foreground [&::-webkit-details-marker]:hidden">
          {title}
          <Icon name="plus" className="text-faint transition-transform duration-pop group-open:rotate-45" />
        </summary>
        {list}
      </details>
      <div className="hidden sm:block">
        <h2 className="font-sans text-caption font-[590] text-foreground">{title}</h2>
        {list}
      </div>
      {children}
    </div>
  );
}

/** The last of the cable, and the socket it goes into: one drawing for a wide page and one for a phone, so the plug is always in view. */
function CableEnd({ w, d, x, className }: { w: number; d: string; x: number; className: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <Cable whole className="ob-run" viewBox={`0 0 ${w} 120`} d={d} />
      <svg focusable="false" className="ob-run" viewBox={`0 0 ${w} 120`} preserveAspectRatio="xMidYMid meet">
        <g transform={`translate(${x} 14)`}>
          <rect width="92" height="92" rx="18" style={{ fill: "var(--ob-front)", stroke: "var(--ob-edge)" }} />
          <rect x="18" y="20" width="56" height="52" rx="12" style={{ fill: "var(--ob-slot)" }} />
          <circle cx="46" cy="11" r="4" fill="#1f9d57" />
          <rect x="-46" y="26" width="72" height="40" rx="10" fill="#c2410c" />
          <rect x="-43" y="27" width="66" height="4" rx="2" fill="#ff9a63" />
        </g>
      </svg>
    </div>
  );
}

/**
 * The footer: the box's floor, the orange cable running along it into its
 * socket, then the brand, four groups of links and the legal line.
 */
export function Footer() {
  return (
    <footer className="ft">
      <CableEnd className="ft-end hidden sm:block" w={1280} x={1076} d="M-500 60 C 60 60 130 20 260 42 C 380 62 350 112 300 104 C 250 96 300 34 430 50 C 620 74 700 96 850 82 C 920 74 960 60 1038 60" />
      <CableEnd className="ft-end sm:hidden" w={390} x={274} d="M-300 70 C -40 84 20 30 92 36 C 150 42 142 98 104 92 C 66 84 104 30 160 44 C 196 54 210 60 236 60" />
      <div className="container-x relative">
        <div className="grid gap-x-8 gap-y-8 pb-6 pt-8 sm:pb-8 sm:pt-12 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <Link href="/" className="flex min-h-11 w-fit items-center gap-2 font-display text-[16px] font-[620] tracking-[-0.015em] text-foreground sm:min-h-0">
              <LogoRing size={22} />
              {site.name}
            </Link>
            <p className="mt-3 max-w-xs text-small text-muted-foreground">
              Chat, docs, projects and calls on your own server, with AI agents that answer to you.
            </p>
            <p className="mt-4 text-small text-muted-foreground">
              Questions before you buy?{" "}
              <a href="mailto:support@onemana.dev" className="link">
                support@onemana.dev
              </a>
            </p>
          </div>

          <div className="sm:grid sm:grid-cols-5 sm:gap-x-6 lg:gap-x-8">
            {Object.entries(footerLinks).map(([group, links]) => (
              <Group key={group} title={group} links={links as readonly FooterLink[]} wide={links.length > 8} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1 pb-8 pt-4 text-[12px] leading-4 text-muted-foreground sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {site.company}
          </p>
          <p>Bengaluru, India · CIN U62013KA2024OPC186285</p>
        </div>
      </div>
    </footer>
  );
}
