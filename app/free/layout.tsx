import type { Metadata } from "next";
import { pageMetadata } from "@/lib/pageMetadata";
import { site } from "@/lib/site";
import { FREE_SEATS } from "@/lib/freePlan";

export const metadata: Metadata = pageMetadata({
  title: "Start OneCamp free",
  description: `Run OneCamp on your own server, free for up to ${FREE_SEATS} people, with chat, docs, tasks, calls and AI teammates. No card.`,
  path: "/free",
  shareTitle: `OneCamp is free for up to ${FREE_SEATS} people`,
  shareDescription: "Chat, tasks, docs, calls and AI teammates on your own server. One command to install. No card.",
});

export default function FreeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
