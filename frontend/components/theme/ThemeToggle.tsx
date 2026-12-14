"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "@/components/icons";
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
      <button
        type="button"
        onClick={() => setPreference(next.value)}
        aria-label={`Theme: ${THEME_LABELS[preference]}. Switch to ${THEME_LABELS[next.value]}.`}
        title={`Theme: ${THEME_LABELS[preference]}`}
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-control border border-border-subtle bg-surface text-icon transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong pointer-coarse:size-11",
          className,
        )}
      >
        <Icon className="size-4" />
      </button>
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
              "inline-flex items-center gap-1.5 rounded-[calc(var(--radius-md)-2px)] px-2.5 py-1.5 text-body-small font-medium transition-colors",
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
