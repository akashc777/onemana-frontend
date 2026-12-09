import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/icons";
import { SpotError } from "@/components/ui/graphics/spots";
import { SECTION_END } from "@/components/ui/Section";

/**
 * What a page that failed while drawing says (app/error.tsx, and
 * app/global-error.tsx when the site's frame itself failed): one calm
 * sentence, Try again, and the way home. Laid out as the missing page is
 * (app/not-found.tsx), with the same picture, the logo's ring with a piece out.
 *
 * It never shows the error itself: a message or a stack is for the logs, and
 * on a page a visitor reads it can carry what should stay on the server. The
 * way home is a plain link, a fresh load, since the page's own scripts are
 * what just failed.
 */
export function ErrorView({ reset }: { reset: () => void }) {
  return (
    <section className={`container-x pt-16 sm:pt-24 ${SECTION_END}`}>
      <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_auto] md:gap-16">
        <div>
          <SpotError size={120} className="mb-6 md:hidden" />
          <h1 className="text-page text-foreground">This page didn&apos;t load</h1>
          <p className="mt-4 max-w-xl text-body-lg text-muted-foreground">
            Something went wrong on our side, not yours, and trying again usually brings it back.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={reset} className={buttonClasses("brand", "lg", "min-h-11")}>
              Try again
            </button>
            <a href="/" className={buttonClasses("ghost", "lg", "min-h-11")}>
              <Icon name="home" />
              Go to the home page
            </a>
          </div>
        </div>
        <SpotError size={240} className="hidden md:block" />
      </div>
    </section>
  );
}
