import { ButtonLink } from "@/components/ui/Button";
import { DocsSearch } from "@/components/docs/DocsSearch";
import { PageTop, Unplugged } from "@/components/site/objects/parts";

/**
 * A docs address with no guide behind it: a guide renamed, or a link typed
 * from memory. Said plainly, with the docs' own search and the way to every
 * guide, instead of the site's general 404, which knew nothing about docs.
 */
export default function DocNotFound() {
  return (
    <PageTop title="There is no guide at this address" lead="It may have been renamed. Search the guides for what you were after, or see them all." object={<Unplugged />} run={false}>
      <DocsSearch className="mt-8 max-w-md" />
      <ButtonLink href="/docs" variant="ghost" className="mt-4">
        All guides
      </ButtonLink>
    </PageTop>
  );
}
