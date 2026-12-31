import Link from "next/link";
import { ChevronLeftIcon } from "@/components/icons";
import { buttonStyles } from "@/components/ui/Button";

interface BackLinkProps {
  /** The page this one belongs to. Back always goes there, never to the home page. */
  href: string;
  label: string;
  variant?: "subtle" | "brand";
}

/** The Back control for nested pages. It links to the parent page, so it works on direct URL access and refresh. */
export function BackLink({ href, label, variant = "subtle" }: BackLinkProps) {
  return (
    <Link href={href} className={buttonStyles({ variant, size: "sm" })}>
      <ChevronLeftIcon className="size-4" />
      {label}
    </Link>
  );
}
