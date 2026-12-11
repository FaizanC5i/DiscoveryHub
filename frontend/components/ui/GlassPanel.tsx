import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type GlassTier = 0 | 1 | 2 | 3 | "inset";

const tierClass: Record<string, string> = {
  "0": "glass-0",
  "1": "glass-1",
  "2": "glass-2",
  "3": "glass-3",
  inset: "glass-inset",
};

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  /** Named surface tier from the v2 design system. Higher tiers sit above more content. */
  tier?: GlassTier;
  /** Adds the 1px top highlight that makes glass feel lit from above. */
  edgeLight?: boolean;
  /** Adds the fine grain layer (never combined with body text on top of a raw shader). */
  grain?: boolean;
  /** Rounded corner token. */
  radius?: "md" | "lg" | "xl" | "2xl" | "3xl";
}

const radiusClass: Record<NonNullable<GlassPanelProps["radius"]>, string> = {
  md: "rounded-[var(--radius-md)]",
  lg: "rounded-[var(--radius-lg)]",
  xl: "rounded-[var(--radius-xl)]",
  "2xl": "rounded-[var(--radius-2xl)]",
  "3xl": "rounded-[var(--radius-3xl)]",
};

/**
 * A named glass surface. Use tier 1 for cards, 2 for raised/popover, 3 for modals and
 * overlays, inset for inputs/wells, and 0 for the page wash. Glass is hierarchy, not
 * decoration: never stack more than two blur layers.
 */
export function GlassPanel({
  tier = 1,
  edgeLight = true,
  grain = false,
  radius = "xl",
  className,
  ...props
}: GlassPanelProps) {
  return (
    <div
      className={cn(
        tierClass[String(tier)],
        edgeLight && "edge-light",
        grain && "grain",
        radiusClass[radius],
        className,
      )}
      {...props}
    />
  );
}
