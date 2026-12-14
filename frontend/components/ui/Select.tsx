import type { SelectHTMLAttributes } from "react";
import { ChevronDownIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

/** Native select styled with the Dropdown/* component tokens. */
export function Select({ className, children, invalid = false, ...props }: SelectProps) {
  return (
    <div className="relative">
      <select
        aria-invalid={invalid || undefined}
        className={cn(
          "h-11 w-full appearance-none rounded-control border border-border bg-surface pr-9 pl-3 text-body-medium text-fg transition-[border-color,box-shadow] outline-none",
          "hover:border-border-brand focus:border-border-brand-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand-strong",
          "disabled:border-border-disabled disabled:bg-surface-disabled disabled:text-fg-disabled",
          invalid && "border-error focus-visible:outline-error",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-icon" />
    </div>
  );
}