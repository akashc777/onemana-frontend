import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { listPublishedPosts } from "@/lib/blog";
import { listPublishedDocs } from "@/lib/docs";
import { audiences } from "@/lib/audiences";
import { alternatives } from "@/lib/alternatives";
import { templates } from "@/lib/templates";
import { getChangelog } from "@/lib/releases";

// Every public page that is not generated from data below. app/sitemap.test.ts
// checks this against the pages in app/, so a new one cannot be left out the
// way /free (the free install, the second action on every page) was.
const STATIC_ROUTES = [
  "",
  "/free",
  "/buy",
  "/tour",
  "/pricing",
  "/compare",
  "/open-source",
  "/verify",
  "/docs",
  "/blog",
  "/changelog",
  "/about",
  "/terms-of-service",
  "/privacy-policy",
  "/security",
  "/refund-policy",
  "/account-ownership-policy",
  "/taxes-on-services",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  // The landing pages come from their own data, so a new one can't be left out.
  const landing = [
    ...audiences.map((a) => `/for/${a.slug}`),
    ...alternatives.map((a) => `/alternatives/${a.slug}`),
    "/templates",
    ...templates.map((t) => `/templates/${t.id}`),
  ];
  const staticEntries: MetadataRoute.Sitemap = [...STATIC_ROUTES, ...landing].map((path) => ({
    url: `${site.url}${path}`,
    lastModified: now,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1 : 0.6,
  }));

  let blogEntries: MetadataRoute.Sitemap = [];
  try {
    const posts = await listPublishedPosts();
    blogEntries = posts.map((p) => ({
      url: `${site.url}/blog/${p.slug}`,
      lastModified: p.updated_at ? new Date(p.updated_at) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));
  } catch {
    // Blog API unreachable at build time - ship the static sitemap.
  }

  let docEntries: MetadataRoute.Sitemap = [];
  try {
    const docs = await listPublishedDocs();
    docEntries = docs.map((d) => ({
      url: `${site.url}/docs/${d.slug}`,
      lastModified: d.updated_at ? new Date(d.updated_at) : now,
      changeFrequency: "monthly",
      priority: 0.7,
    }));
  } catch {
    // Docs API unreachable at build time - ship without doc entries.
  }

  // Each changelog entry has a page of its own; none when GitHub is silent.
  const changelogEntries: MetadataRoute.Sitemap = ((await getChangelog()) ?? []).map((e) => ({
    url: `${site.url}/changelog/${e.slug}`,
    lastModified: new Date(e.publishedAt),
    changeFrequency: "yearly",
    priority: 0.5,
  }));

  return [...staticEntries, ...blogEntries, ...docEntries, ...changelogEntries];
}
