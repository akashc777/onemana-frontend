"use client";

import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { site } from "@/lib/site";
import { ButtonLink } from "@/components/ui/Button";
import { LicenseInstall } from "@/components/site/LicenseInstall";
import { parseLicenseKey } from "@/lib/installCommand";
import { readPurchase, withoutAddressSecrets } from "@/lib/purchaseHandoff";
import { setupHref } from "@/lib/setup";
import { WORKSPACE_ZONE } from "@/lib/workspaceAddress";
import { cloudLive } from "@/lib/cloudPrice";
import { fetchPricingClient, setupEstimateFor, taxWords, type SetupEstimate } from "@/lib/pricing";
import { useVisitorRegion } from "@/hooks/useVisitorRegion";
import { Tile } from "@/components/ui/graphics/Tile";
import { glyphs } from "@/components/account/AccountParts";
import { CampCanvas } from "@/components/ui/v3";
import { Celebration } from "@/components/site/Celebration";

export default function SuccessPage() {
  return (
    // The receipt reads this tab's checkout, so it only renders in the
    // browser; the frame holds the window meanwhile, so nothing jumps when it does.
    <Suspense fallback={<div className="min-h-[calc(100dvh-3.5rem)]" role="status" aria-label="Loading your receipt…" />}>
      <SuccessInner />
    </Suspense>
  );
}

// The checkout's result never changes while this page shows it, so there is
// nothing to subscribe to; and the server has no result at all.
const noUpdates = () => () => {};
const noResultOnServer = () => null;

function SuccessInner() {
  const params = useSearchParams();
  const pending = params.get("pending") === "1";
  const isCloud = params.get("cloud") === "1";
  // The key and email come from the checkout in this tab, never from the
  // address: a ?key= in a link is ignored. See lib/purchaseHandoff.
  const purchase = useSyncExternalStore(noUpdates, readPurchase, noResultOnServer);
  const key = parseLicenseKey(purchase?.key);
  const email = purchase?.email || "your email";
  // Chosen at checkout: the payment names the workspace, so there is nothing
  // to choose here. See lib/workspaceAddress.
  const address = purchase?.slug ? `${purchase.slug}.${WORKSPACE_ZONE}` : "";
  // The page that follows the set-up, when the store named one.
  const follow = setupHref(purchase?.setup);
  // Opened from a bookmark, another tab or a link: there is no purchase here
  // to show, so the page says where the receipt is instead of claiming a
  // payment it knows nothing about. ?cloud=1 and ?pending=1 are no proof of
  // one: they are the addresses the checkout leaves, so they are what a
  // bookmark, another tab or a shared link carries.
  const direct = !purchase;
  // The invoice is named for where the buyer is: the country they chose at
  // checkout, else the browser's guess. GST is for India only.
  const region = useVisitorRegion();
  const invoice = taxWords(purchase?.country ? purchase.country === "IN" : region?.inIndia).invoice;
  const Invoice = invoice.charAt(0).toUpperCase() + invoice.slice(1);

  // An older link still carries the key and email: take them out of the
  // address bar, as the account page does with its sign-in link.
  useEffect(() => {
    const clean = withoutAddressSecrets(window.location.href);
    if (clean) window.history.replaceState(null, "", clean);
  }, []);

  // How long, from the backend's one estimate for the size bought.
  const [estimate, setEstimate] = useState<SetupEstimate | null>(null);
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!isCloud) return;
    let alive = true;
    fetchPricingClient().then((p) => {
      if (!alive) return;
      setEstimate(setupEstimateFor(p, purchase?.size === "business"));
      setLive(!!cloudLive(p));
    });
    return () => {
      alive = false;
    };
  }, [isCloud, purchase?.size]);

  const mark = direct
    ? { hue: "sky" as const, glyph: glyphs.receipt }
    : isCloud
      ? { hue: "lake" as const, glyph: glyphs.cloud }
      : pending && !key
        ? { hue: "sun" as const, glyph: glyphs.clock }
        : { hue: "moss" as const, glyph: glyphs.check };
  const title = direct
    ? "Your receipt is in your email"
    : isCloud
      ? "Welcome to OneCamp Cloud"
      : pending && !key
        ? "Payment received"
        : "Your licence is ready";

  return (
    <section className="container-x min-h-[calc(100dvh-3.5rem)] pb-24 pt-6 sm:pt-10">
      {/* The page's one camp canvas (site.md B6), with the plan's mark and the title on its paper. */}
      {/* Quiet rings: the canvas holds the title, and the full set scattered a
          gradient arc, a dashed ring and two dots across it (AUDIT.md D3). */}
      <CampCanvas rings="quiet" className="flex h-[220px] flex-col justify-end rounded-[20px] p-6 sm:h-[280px] sm:rounded-4xl sm:p-10">
        {direct ? (
          <Tile hue={mark.hue} size="lg">
            {mark.glyph}
          </Tile>
        ) : (
          // A purchase that just went through gets its moment; a receipt
          // opened from a bookmark does not.
          <Celebration>
            <Tile hue={mark.hue} size="lg">
              {mark.glyph}
            </Tile>
          </Celebration>
        )}
        <h1 className="in-lift mt-5 max-w-2xl text-balance text-page text-foreground">
          {title}
        </h1>
      </CampCanvas>
      <div className="mt-10 max-w-2xl">

        {direct ? (
          <p className="mt-3 text-body-lg text-muted-foreground">
            This page shows a purchase made in this browser tab, and there is none here.{" "}
            {isCloud
              ? `Your welcome email and ${invoice} are in the email you subscribed with, and your workspace is on your account page.`
              : `Your licence key, install command and ${invoice} are in the email you paid with, and on your account page.`}
          </p>
        ) : isCloud ? (
          /* WHAT HAPPENS NEXT, AND WHERE TO FOLLOW IT. A buyer who named the
             workspace on /buy has nothing left to do: the payment names it and
             building starts. One who did not is asked for the address, the one
             thing the build waits on. Either way the next place to go is the
             account page, which is the main button below; this page used to
             offer the setup docs and GitHub instead, which are for self-hosting. */
          <>
            <p className="mt-3 text-body-lg text-muted-foreground">
              Thank you for subscribing. We run your workspace for you: set up, backed up and kept up to date.
            </p>
            <div className="mt-8 rounded-2xl bg-card p-5 shadow-e1 sm:p-6">
              {address ? (
                <>
                  <p className="font-medium text-foreground">We are setting up <span className="inline-block max-w-full break-words">{address}</span></p>
                  {estimate && <p className="mt-1 text-small text-foreground/80">{estimate.sentence}</p>}
                  <p className="mt-2 text-small text-muted-foreground">
                    Nothing more is needed from you. We email{" "}
                    <span className="font-medium text-foreground">{email}</span> the moment it is ready,
                    with a link to choose your password; you sign in with that address. If someone
                    took the name in the minutes before your payment, the welcome email says so and
                    you choose another.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-medium text-foreground">Choose your workspace address</p>
                  <p className="mt-1 text-small text-muted-foreground">
                    Free on <span className="font-medium text-foreground">onemana.dev</span>, for example{" "}
                    <span className="font-mono text-caption">acme.onemana.dev</span>. Want a domain you own
                    instead? Reply to the welcome email and we set it up with you.
                  </p>
                  {estimate && <p className="mt-2 text-small text-foreground/80">{estimate.sentence}</p>}
                  <p className="mt-2 text-small text-muted-foreground">
                    The welcome email arriving at <span className="font-medium text-foreground">{email}</span> has
                    a button that signs you straight in, or continue below with a code.
                  </p>
                </>
              )}
            </div>
            <p className="mt-4 text-small text-muted-foreground">
              {Invoice} is on its way to <span className="font-medium text-foreground">{email}</span>.
              Your plan also includes a self-host licence{live && " for as long as Cloud is paid"}, in the same email and on your account page,
              should you ever want to run OneCamp yourself.
            </p>
          </>
        ) : pending && !key ? (
          <p className="mt-3 text-body-lg text-muted-foreground">
            Thank you for your purchase. Your licence key and setup instructions are being prepared and arrive at{" "}
            <span className="font-medium text-foreground">{email}</span> within a minute, with {invoice}.
          </p>
        ) : (
          <p className="mt-3 text-body-lg text-muted-foreground">
            Welcome to OneCamp. We&apos;ve also emailed your key, install command, and {invoice} to{" "}
            <span className="font-medium text-foreground">{email}</span>.
          </p>
        )}

        {key && <LicenseInstall licenseKey={key} isCloud={isCloud} />}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          {direct ? (
            <>
              <ButtonLink href="/account" variant="brand">Go to your account</ButtonLink>
              {isCloud ? (
                <ButtonLink href="/docs/cloud" variant="ghost">How OneCamp Cloud works</ButtonLink>
              ) : (
                <ButtonLink href="/docs/installation" variant="ghost">Read the install guide</ButtonLink>
              )}
            </>
          ) : isCloud ? (
            <>
              {/* An address still to choose stays first: the set-up waits for it. */}
              {follow && address && <ButtonLink href={follow} variant="brand">Follow your workspace</ButtonLink>}
              <ButtonLink href="/account" variant={follow && address ? "ghost" : "brand"}>
                {address ? "Go to your account" : "Choose your address"}
              </ButtonLink>
              {follow ? (
                !address && <ButtonLink href={follow} variant="ghost">Follow your workspace</ButtonLink>
              ) : (
                <ButtonLink href="/docs/cloud" variant="ghost">How OneCamp Cloud works</ButtonLink>
              )}
            </>
          ) : (
            <>
              <ButtonLink href="/docs/installation" variant="brand">Read the install guide</ButtonLink>
              <ButtonLink href={site.githubOrgUrl} external variant="ghost">Open-source on GitHub</ButtonLink>
            </>
          )}
        </div>
        <p className="mt-8 border-t border-border pt-6 text-small text-muted-foreground">
          Didn&apos;t get the email? Check spam, or write to support@onemana.dev with your payment id.
        </p>
      </div>
    </section>
  );
}
