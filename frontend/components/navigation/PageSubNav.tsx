import type { ReactNode } from "react";
import { BackLink } from "./BackLink";

interface PageSubNavProps {
  /** The parent page the Back link returns to. */
  backHref: string;
  backLabel: string;
  /** Default is the quiet "subtle" button; "brand" matches the project tab bar. */
  backVariant?: "subtle" | "brand";
  /** The page's name, shown in the centre when `center` is not given. */
  title?: string;
  /** Custom centre content (tabs, section switch). Takes precedence over `title`. */
  center?: ReactNode;
  /** Optional control on the right, such as a toggle. */
  trailing?: ReactNode;
}

/** Bar under the header for nested pages: Back on the left, the page name or tabs in the centre. */
export function PageSubNav({
  backHref,
  backLabel,
  backVariant = "subtle",
  title,
  center,
  trailing,
}: PageSubNavProps) {
  return (
    <div className="sticky top-0 z-10 border-b border-border-subtle glass-1">
      <div className="grid h-14 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex">
          <BackLink href={backHref} label={backLabel} variant={backVariant} />
        </div>
        {center ?? (
          <h1 className="m-0 text-center text-title-small font-semibold text-fg-brand">{title}</h1>
        )}
        <div className="flex justify-end">{trailing}</div>
      </div>
    </div>
  );
}
