import { Dot } from "@/components/ui/v3";
import { Tile } from "@/components/ui/graphics/Tile";
import { Icon } from "@/components/ui/icons";
import { docsGroupStyle } from "@/lib/docsGroups";
import type { AreaHue } from "@/lib/areas";

/**
 * A group of guides wears the hue of the part of OneCamp it is about (Chat is
 * sky, Tables lake, AI the agent's indigo), and a group that is no area
 * (Getting started, Admin and security, Deployment) is neutral ink (design
 * v3.1). The table is lib/docsGroups.ts, which a guide's share card reads too.
 */
export function docsGroupHue(category: string): AreaHue | "ink" {
  return docsGroupStyle(category).hue;
}

/** The group's tile on the docs index: its icon on its tint, or its initial for a group the table can't name. */
export function DocsGroupTile({ category }: { category: string }) {
  const { icon, hue } = docsGroupStyle(category);
  return icon ? (
    <Tile hue={hue} size="lg">
      <Icon name={icon} />
    </Tile>
  ) : (
    <Tile hue={hue} size="lg">
      <span className="text-small font-[590]">{category.trim().slice(0, 1).toUpperCase()}</span>
    </Tile>
  );
}

/** The group's dot in the sidebar, beside its name: identity as a dot (site.md G7). */
export function DocsGroupDot({ category }: { category: string }) {
  return <Dot hue={docsGroupHue(category)} size={7} />;
}
