import type { Metadata } from "next";
import { CompareView } from "@/components/site/CompareView";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";
import { getPricing } from "@/lib/pricing";
import { rivalNames } from "@/lib/compare";

export const revalidate = 300;

// Named from the page's own list, so a search result cannot promise a
// different set of rivals from the page it opens (it once listed four of six).
const DESCRIPTION = `OneCamp against ${rivalNames()}: how each one bills you, what governs its agents, and what each of them does better.`;

export const metadata: Metadata = pageMetadata({
  title: "Compare",
  description: DESCRIPTION,
  path: "/compare",
  shareTitle: `Compare ${site.name}`,
});

export default async function ComparePage() {
  return <CompareView pricing={await getPricing()} />;
}
