import { listPublishedDocs, type DocPage } from "@/lib/docs";
import { llmsText } from "@/lib/llms";
import { getPricing } from "@/lib/pricing";

// The site in plain text, for an AI (lib/llms.ts). As fresh as /pricing.
export const revalidate = 300;

export async function GET() {
  const [pricing, docs] = await Promise.all([getPricing(), listPublishedDocs().catch((): DocPage[] => [])]);
  return new Response(llmsText(pricing, docs), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
