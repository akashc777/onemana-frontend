import type { Metadata } from "next";
import { SetupPage } from "@/components/setup/SetupPage";

// The link in a customer's mail to follow their workspace being set up. It asks
// for no sign-in, so its address is a key (lib/setup): no index, no referrer,
// no copy in a cache, and nothing about it in the page's own head.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your workspace",
  description: "How far your OneCamp workspace is.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page({ params }: { params: { token: string } }) {
  return <SetupPage token={params.token} />;
}
