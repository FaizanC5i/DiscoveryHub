import type { ReactNode } from "react";
import { BackLink } from "./BackLink";

interface PageSubNavProps {
  /** The parent page the Back link returns to. */
  backHref: string;
  backLabel: string;
  /** The page's name, shown in the centre. */
  title: string;
  /** Optional control on the right, such as a toggle. */
  trailing?: ReactNode;
}

/** Bar under the header for nested pages: Back on the left, the page name in the centre. */
export function PageSubNav({ backHref, backLabel, title, trailing }: PageSubNavProps) {
  return (
    <div className="sticky top-0 z-10 border-b border-border-subtle bg-surface">
      <div className="grid min-h-14 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex">
          <BackLink href={backHref} label={backLabel} />
        </div>
        <h1 className="m-0 text-center text-title-small font-semibold text-fg-brand">{title}</h1>
        <div className="flex justify-end">{trailing}</div>
      </div>
    </div>
  );
}
