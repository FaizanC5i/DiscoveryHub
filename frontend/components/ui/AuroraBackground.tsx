import { cn } from "@/lib/cn";
import { ShaderSurface } from "./ShaderSurface";

interface AuroraBackgroundProps {
  /** Optional WebGL atmosphere on top of the CSS layers (falls back to CSS-only). */
  shader?: boolean;
  /** Soft vignette that keeps content areas calm. */
  veil?: boolean;
  className?: string;
}

/**
 * The v2 "Horizon field": a slow aurora gradient with grain, confined to the edges of a
 * surface. It is purely atmospheric (aria-hidden, pointer-events none) and degrades to CSS
 * gradients, then to nothing under reduced transparency or forced colors.
 */
export function AuroraBackground({ shader = false, veil = true, className }: AuroraBackgroundProps) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div className="aurora-field" />
      {shader ? <ShaderSurface className="absolute inset-0 opacity-60" /> : null}
      {veil ? <div className="aurora-veil" /> : null}
    </div>
  );
}
