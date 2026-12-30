import { cn } from "@/lib/cn";

interface ProgressBarProps {
  value: number;
  label: string;
  className?: string;
}

/** Progress/Track and Progress/Indicator component tokens. */
export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clamped}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-disabled", className)}
    >
      <div className="h-full rounded-full bg-accent transition-[width] duration-(--motion-duration-base) ease-(--motion-ease-standard)" style={{ width: `${clamped}%` }} />
    </div>
  );
}
