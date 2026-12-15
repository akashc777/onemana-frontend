import { Icon, NewTabMark } from "@/components/ui/icons"
import { AREAS } from "@/lib/areas"
import { factsFor, formatStars, starsInWords, type OpenSourceFacts } from "@/lib/github"
import { REPO_COPY, repoUrl } from "@/lib/openSource"
import { repoFactsLine } from "@/components/site/RepoCard"

const DRAWN = ["server", "web", "desktop", "bar"] as const

/** The box taken apart: four parts on a shelf, each with its licence stamped on it, each the link to its code. */
export function Parts({ facts }: { facts: OpenSourceFacts | null }) {
  return (
    <ul className="hm-parts">
      {REPO_COPY.map((c, i) => {
        const f = factsFor(facts, c.repo)
        const { stars, when } = repoFactsLine(f)
        return (
          <li key={c.repo} data-part={DRAWN[i]}>
            <a href={f?.url ?? repoUrl(c.repo)} target="_blank" rel="noreferrer">
              <span aria-hidden="true" className="hm-part">
                {i === 0 && <span className="hm-mini">{AREAS.map((a) => <i key={a} data-area={a} />)}</span>}
                {i === 1 && <span className="hm-lines"><i /><i /><i /><i /></span>}
                {i === 2 && <span className="hm-lines"><i /><i /></span>}
                {i === 3 && <span className="hm-tiled"><b><i />3 unread<i />1 approval</b><i /><i /></span>}
              </span>
              <span className="hm-stamp"><span className="sr-only">Licence: </span>{f?.licence ?? c.licence}</span>
              <h3>{c.role}<NewTabMark /><span className="sr-only">, read the code</span></h3>
              <p>{c.line}</p>
              {(stars !== null || when) && <p className="hm-when">{stars !== null && <><Icon name="star" size={14} /><span aria-hidden="true">{formatStars(stars)}</span><span className="sr-only">{starsInWords(stars)}</span> </>}{when}</p>}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
