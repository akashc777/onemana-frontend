import Link from "next/link";
import { MissingPath } from "@/components/site/MissingPath";
import { PageTop, Unplugged } from "@/components/site/objects/parts";
import { SECTION_END } from "@/components/ui/Section";

/** The places people are usually looking for, each a drawer to open. */
const WAYS = [
  { href: "/", title: "The home page", paint: "chat" },
  { href: "/pricing", title: "Pricing", paint: "projects" },
  { href: "/docs", title: "The docs", paint: "docs" },
  { href: "/docs#search", title: "Search the docs", paint: "tables" },
] as const;

/**
 * A missing page: the cable out of its socket, one row of the record (what
 * was asked for, and what happened), and the four places people are usually
 * looking for as drawers to press. No joke in the words.
 */
export default function NotFound() {
  return (
    <>
      <PageTop title="There is no page here" lead="The address may be mistyped, or the page may have moved." object={<Unplugged />} run={false}>
        <div className="strip mt-8 max-w-[430px] !px-6 !pb-8 !pt-5 font-mono text-[14px] leading-6">
          <p className="m-0">#404 page.not_found</p>
          <p className="m-0">
            GET <MissingPath />
          </p>
        </div>
      </PageTop>
      <nav aria-label="Where to go instead" className={`container-x pt-14 ${SECTION_END}`}>
        <ul role="list" className="ob-recess m-0 list-none sm:grid-cols-2 lg:grid-cols-4">
          {WAYS.map((w) => (
            <li key={w.href}>
              <Link href={w.href} data-paint={w.paint} className="ob-drawer">
                {w.title}
                <span aria-hidden="true" className="ob-hole" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
