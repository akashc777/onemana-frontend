"use client";

import "./globals.css";
import { ErrorView } from "@/components/site/ErrorView";
import { THEME_SCRIPT } from "@/components/providers/ThemeProvider";
import { fontMono, fontRupee, fontSans } from "@/lib/fonts";

/**
 * The site's frame itself failed (the root layout), so this draws the whole
 * document in its place: the same fonts and theme as every page, and the same
 * calm page as app/error.tsx. The error is not shown.
 *
 * The theme: served as a page, the theme script the frame runs sets it before
 * the first paint, so a dark reader is not flashed with a light page. Drawn by
 * React in the browser (the frame failed after loading), an inline script
 * does not run, and this <html> would drop the class the frame's script set;
 * so the theme the page was showing is carried over here.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const theme = shownTheme();
  const fonts = `${fontSans.variable} ${fontMono.variable} ${fontRupee.variable}`;
  return (
    <html
      lang="en"
      className={theme ? `${fonts} ${theme}` : fonts}
      style={theme ? { colorScheme: theme } : undefined}
      suppressHydrationWarning
    >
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

/** The theme the page shows now (the frame's script set it), or null on the server. */
function shownTheme(): "light" | "dark" | null {
  if (typeof document === "undefined") return null;
  const shown = document.documentElement.classList;
  return shown.contains("dark") ? "dark" : shown.contains("light") ? "light" : null;
}
