/**
 * The theme script and the names it shares with the theme provider
 * (./ThemeProvider). A plain module, not a client one, so the root layout, a
 * server component, can put the script's text in the page's <head>.
 */

/** Where the reader's choice is kept (next-themes' key, so an old choice holds). */
export const KEY = "theme";
export const MEDIA = "(prefers-color-scheme: dark)";
/** The choice, named on <html> for the bar's switch. */
export const CHOICE_ATTR = "data-theme-choice";

/** pinThemeColor as the theme script runs it, before React; themeChoice.test runs both. */
const PIN_SCRIPT = `document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){var o=m.getAttribute("data-media");if(o===null){o=m.getAttribute("media")||"";m.setAttribute("data-media",o)}m.setAttribute("media",c?(o.indexOf(c)>-1?"all":"not all"):o)})`;

/**
 * Puts the theme on <html> before the page paints. It does what applyTheme()
 * does; a stored choice it cannot read means following the system. It also
 * names the choice on <html> (data-theme-choice), so the bar's switch shows
 * System, Light or Dark from the first paint (components/site/ThemeToggle).
 *
 * It runs inline in the root layout's <head>, so it runs before the body
 * exists, and a browser paints nothing before the body. It sat first in
 * <body> once: an inline script there waits for the page's stylesheets, and
 * when they arrived a slow phone could paint the light body before the
 * parser came back to run it (7 of 30 dark loads at CPU x4, 14 Dec 2026).
 */
export const THEME_SCRIPT = `(function(){var d=document.documentElement,c=null;try{c=localStorage.getItem(${JSON.stringify(KEY)})}catch(e){}if(c!=="light"&&c!=="dark")c=null;var t=c||(matchMedia(${JSON.stringify(MEDIA)}).matches?"dark":"light");d.classList.remove("light","dark");d.classList.add(t);d.style.colorScheme=t;d.setAttribute(${JSON.stringify(CHOICE_ATTR)},c||"system");${PIN_SCRIPT}})()`;
