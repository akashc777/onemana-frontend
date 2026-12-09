"use client";

import { ErrorView } from "@/components/site/ErrorView";

/**
 * A page that threw while drawing, inside the site's frame (the nav and the
 * footer stay). Without it a visitor saw Next's bare "Application error".
 * The error is not shown; Next has already reported it to the server's logs.
 */
export default function PageError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView reset={reset} />;
}
