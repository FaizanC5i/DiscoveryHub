"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { THEME_LABELS, type ThemePreference } from "@/lib/theme";
import { useTheme } from "./ThemeProvider";

const OPTIONS: { value: ThemePreference; Icon: typeof SunIcon }[] = [
  { value: "light", Icon: SunIcon },
  { value: "dark", Icon: MoonIcon },
  { value: "system", Icon: MonitorIcon },
];

interface ThemeToggleProps {
  /** "segmented" shows all three choices; "icon" cycles them in place. */
  variant?: "segmented" | "icon";
  className?: string;
}

/**
 * Theme control. Renders a stable placeholder until mounted so server and client markup match,
 * then reflects the persisted preference.
 */
export function ThemeToggle({ variant = "segmented", className }: ThemeToggleProps) {
  const { preference, resolved, setPreference, mounted } = useTheme();

  if (variant === "icon") {
    const current = OPTIONS.find((option) => option.value === preference) ?? OPTIONS[2];
    const next = OPTIONS[(OPTIONS.indexOf(current) + 1) % OPTIONS.length];
    const Icon = mounted ? current.Icon : MonitorIcon;

    return (
      <Button
        variant="outline"
        size="icon"
        onClick={() => setPreference(next.value)}
        aria-label={`Theme: ${THEME_LABELS[preference]}. Switch to ${THEME_LABELS[next.value]}.`}
        title={`Theme: ${THEME_LABELS[preference]}`}
        className={className}
      >
        <Icon className="size-4" />
      </Button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Theme"
      className={cn(
        "inline-flex items-center gap-1 rounded-control border border-border-subtle glass-inset p-1",
        className,
      )}
      data-resolved-theme={resolved}
    >
      {OPTIONS.map(({ value, Icon }) => {
        const active = mounted && preference === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setPreference(value)}
            aria-pressed={active}
            className={cn(
              "motion-interactive inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-body-small font-medium",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              active
                ? "bg-surface text-fg shadow-[var(--elevation-1)]"
                : "text-fg-muted hover:text-fg",
            )}
          >
            <Icon className="size-3.5" />
            {THEME_LABELS[value]}
          </button>
        );
      })}
    </div>
  );
}
