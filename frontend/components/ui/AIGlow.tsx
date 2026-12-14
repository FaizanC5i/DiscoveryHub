import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface AIGlowProps {
  children: ReactNode;
  /** True while the AI is working; the glow animates only then. */
  active?: boolean;
  className?: string;
}

/**
 * The v2 "AI is thinking" surface: a slow shifting glow behind the content. Under reduced
 * motion the glow becomes a static tint, and it is always purely decorative.
 */
export function AIGlow({ children, active = true, className }: AIGlowProps) {
  return (
    <div className={cn("relative rounded-panel", active && "ai-glow", className)}>
      {children}
    </div>
  );
}
