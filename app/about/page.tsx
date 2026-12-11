import type { Metadata } from "next";
import { AboutView } from "@/components/site/AboutView";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: `Who builds ${site.name}: OneMana Solutions, a one-person company in Bengaluru, and what that means for a team that runs it.`,
  path: "/about",
  shareTitle: `About ${site.name}`,
  shareDescription: `OneMana builds ${site.name}, the self-hosted workspace for chat, docs, tasks, video, calendar, and local AI.`,
  twitterDescription: `OneMana builds ${site.name}, the self-hosted workspace for teams that want their data on their server.`,
});

export default function AboutPage() {
  return <AboutView />;
}