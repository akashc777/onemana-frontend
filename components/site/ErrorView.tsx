import { PageTop, Unplugged } from "@/components/site/objects/parts";
import { buttonClasses } from "@/components/ui/Button";

/**
 * What a page that failed while drawing says (app/error.tsx, and
 * app/global-error.tsx when the site's frame itself failed): one calm
 * sentence, Try again, and the way home, beside the cable out of its socket
 * (the missing page, app/not-found.tsx, has the same picture).
 *
 * It never shows the error itself: a message or a stack is for the logs, and
 * on a page a visitor reads it can carry what should stay on the server. The
 * way home is a plain link, a fresh load, since the page's own scripts are
 * what just failed.
 */
export function ErrorView({ reset }: { reset: () => void }) {
  return (
    <PageTop
      title="This page didn't load"
      lead="Something went wrong on our side, not yours, and trying again usually brings it back."
      object={<Unplugged />}
      run={false}
    >
      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className={buttonClasses("brand", "xl")}>
          Try again
        </button>
        <a href="/" className={buttonClasses("ghost", "xl")}>
          Go to the home page
        </a>
      </div>
    </PageTop>
  );
}
