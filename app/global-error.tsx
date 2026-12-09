"use client";

import "./globals.css";
import { ErrorView } from "@/components/site/ErrorView";
import { THEME_SCRIPT } from "@/components/providers/ThemeProvider";
import { fontMono, fontRupee, fontSans } from "@/lib/fonts";

/**
 * The site's frame itself failed (the root layout), so this draws the whole
 * document in its place: the same fonts and theme as every page (the theme
 * script the frame runs, so a dark reader is not flashed with a light page),
 * and the same calm page as app/error.tsx. The error is not shown.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en" className={`${fontSans.variable} ${fontMono.variable} ${fontRupee.variable}`} suppressHydrationWarning>
      <head>
        <title>This page didn&apos;t load · OneMana</title>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col bg-background font-sans antialiased">
        <main id="main" className="flex-1">
          <ErrorView reset={reset} />
        </main>
      </body>
    </html>
  );
}
