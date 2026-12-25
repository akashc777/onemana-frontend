import { LegalPageView } from "@/components/site/LegalPageView";
import { legalMetadata } from "@/lib/legalPages";

export const metadata = legalMetadata("security");

export default function Page() {
  return <LegalPageView slug="security" />;
}
