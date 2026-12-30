import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Avatar } from "@/components/ui/Avatar";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { PlatformSwitcher } from "./PlatformSwitcher";
import { cn } from "@/lib/cn";
import type { User } from "@/types/user";

interface AppHeaderProps {
  user: User;
  /** Centered page title, shown from the md breakpoint up. */
  title?: string;
  /** "contained" matches the page content width; "full" spans the viewport. */
  width?: "contained" | "full";
}

export function AppHeader({ user, title, width = "contained" }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle glass-1">
      <div
        className={cn(
          "mx-auto grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 sm:px-6 lg:px-8",
          width === "contained" && "max-w-5xl",
        )}
      >
        <div className="flex items-center gap-4">
          <Logo showName={false} />
          <PlatformSwitcher />
        </div>

        <p className="hidden max-w-[32rem] truncate text-title-small font-semibold text-fg md:block">
          {title}
        </p>

        <div className="col-start-3 flex items-center justify-end gap-3">
          <ThemeToggle variant="icon" />
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} />
            <span className="hidden text-body-medium font-semibold text-fg sm:inline">{user.name}</span>
          </div>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}