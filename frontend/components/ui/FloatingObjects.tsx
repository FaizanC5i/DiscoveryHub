import { cn } from "@/lib/cn";

interface FloatingObjectsProps {
  className?: string;
}

/**
 * The v2 floating-object kit: layered glass panes, a document plane, a data chip and the
 * Signal, drawn with design tokens so they re-light themselves in both themes. Original
 * geometry, no third-party assets. Decorative only.
 */
export function FloatingObjects({ className }: FloatingObjectsProps) {
  return (
    <svg
      viewBox="0 0 520 420"
      aria-hidden="true"
      focusable="false"
      className={cn("w-full max-w-xl", className)}
    >
      <defs>
        <linearGradient id="fo-pane-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--color-brand-200)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--color-signal-200)" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="fo-pane-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-ink-0)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="var(--color-brand-100)" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="fo-doc" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--color-ink-0)" stopOpacity="0.96" />
          <stop offset="100%" stopColor="var(--color-ink-50)" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="fo-signal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--color-brand-400)" />
          <stop offset="100%" stopColor="var(--color-signal-300)" />
        </linearGradient>
        <filter id="fo-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="18" stdDeviation="18" floodColor="var(--color-ink-900)" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* Back pane */}
      <g transform="rotate(-14 210 190)" filter="url(#fo-shadow)">
        <rect x="70" y="96" width="240" height="150" rx="26" fill="url(#fo-pane-b)" stroke="var(--color-brand-200)" strokeOpacity="0.7" />
        <rect x="96" y="126" width="86" height="10" rx="5" fill="var(--color-brand-300)" opacity="0.7" />
        <rect x="96" y="148" width="140" height="8" rx="4" fill="var(--color-ink-300)" opacity="0.5" />
        <rect x="96" y="166" width="120" height="8" rx="4" fill="var(--color-ink-300)" opacity="0.4" />
      </g>

      {/* Front glass pane */}
      <g transform="rotate(8 300 240)" filter="url(#fo-shadow)">
        <rect x="196" y="170" width="220" height="132" rx="24" fill="url(#fo-pane-a)" fillOpacity="0.55" stroke="var(--color-brand-100)" strokeOpacity="0.9" />
        <rect x="218" y="196" width="70" height="70" rx="16" fill="var(--color-brand-500)" opacity="0.8" />
        <rect x="302" y="200" width="92" height="9" rx="4.5" fill="var(--color-ink-0)" opacity="0.85" />
        <rect x="302" y="220" width="70" height="8" rx="4" fill="var(--color-ink-0)" opacity="0.6" />
        <rect x="302" y="238" width="82" height="8" rx="4" fill="var(--color-ink-0)" opacity="0.45" />
      </g>

      {/* Document plane */}
      <g transform="rotate(-5 120 300)" filter="url(#fo-shadow)">
        <rect x="60" y="268" width="150" height="104" rx="18" fill="url(#fo-doc)" stroke="var(--color-border-default-subtle)" />
        <rect x="80" y="290" width="64" height="8" rx="4" fill="var(--color-brand-400)" opacity="0.8" />
        <rect x="80" y="308" width="108" height="6" rx="3" fill="var(--color-ink-300)" opacity="0.55" />
        <rect x="80" y="322" width="96" height="6" rx="3" fill="var(--color-ink-300)" opacity="0.45" />
        <rect x="80" y="336" width="72" height="6" rx="3" fill="var(--color-ink-300)" opacity="0.35" />
      </g>

      {/* Data chip */}
      <g transform="rotate(12 400 120)" filter="url(#fo-shadow)">
        <rect x="356" y="84" width="120" height="64" rx="16" fill="var(--color-bg-default-primary)" stroke="var(--color-border-default-subtle)" />
        <rect x="372" y="112" width="14" height="20" rx="4" fill="var(--color-brand-300)" />
        <rect x="392" y="102" width="14" height="30" rx="4" fill="var(--color-brand-400)" />
        <rect x="412" y="94" width="14" height="38" rx="4" fill="var(--color-signal-400)" />
        <rect x="432" y="108" width="14" height="24" rx="4" fill="var(--color-brand-200)" />
      </g>

      {/* Signal focal light */}
      <g transform="translate(300 150)">
        <circle r="34" fill="var(--color-signal-glow)" opacity="0.5" />
        <path
          d="M0-26c1.6 13.4 11 22.8 24.4 24.4C11 0 1.6 9.4 0 22.8-1.6 9.4-11 0-24.4-1.6-11-3.2-1.6-12.6 0-26Z"
          transform="translate(0 1)"
          fill="url(#fo-signal)"
        />
      </g>
    </svg>
  );
}
