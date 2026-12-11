import type { Metadata } from "next";
import type { Audience } from "@/lib/audiences";
import { pageMetadata } from "@/lib/pageMetadata";

/** Metadata for a landing page (an audience, a rival, a template) at `path`, e.g. "/for/agencies". */
export function landingMetadata(a: Pick<Audience, "seoTitle" | "seoDescription">, path: string): Metadata {
  return pageMetadata({ title: a.seoTitle, description: a.seoDescription, path });
}
