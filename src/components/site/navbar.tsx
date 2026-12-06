"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/Providers/ThemeProvider";
import { getBaseUrl } from "../../../lib/getBaseUrl";
import { cn } from "@/lib/utils";

// The wordmark: a small safelight lamp beside the name
function Wordmark({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Takusa Verse home"
      className="group flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-safelight"
    >
      <span
        aria-hidden
        className="size-2.5 rounded-full bg-safelight shadow-[0_0_10px_3px_rgb(192_57_43/0.55)] transition-shadow group-hover:shadow-[0_0_16px_5px_rgb(192_57_43/0.7)]"
      />
      <span className="display text-[1.7rem] lowercase text-slate-900 dark:text-silver">takusa</span>
    </Link>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative whitespace-nowrap rounded-sm px-1 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
        // The active page is underlined in safelight red
        "after:absolute after:inset-x-1 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-safelight after:transition-opacity",
        active
          ? "text-slate-900 after:opacity-100 dark:text-silver"
          : "text-slate-600 after:opacity-0 hover:text-slate-900 dark:text-fog dark:hover:text-silver",
      )}
    >
      {children}
    </Link>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const label = theme === "light" ? "Switch to dark mode" : "Switch to light mode";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className="grid size-9 place-items-center rounded-md text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-safelight dark:text-fog dark:hover:bg-tray dark:hover:text-silver"
    >
      {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

const initialsOf = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const loggedIn = status === "authenticated";
  const userName = session?.user?.name || "You";

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-slate-200/80 bg-baryta/90 backdrop-blur-md dark:border-white/[0.06] dark:bg-umber/90">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-6">
        <Wordmark href={loggedIn ? "/public-feed" : "/"} />

        <nav aria-label="Main" className="flex items-center gap-3 sm:gap-6">
          {loggedIn ? (
            <>
              <NavLink href="/public-feed">Explore</NavLink>
              <NavLink href="/profile">Profile</NavLink>
              <span className="hidden sm:contents">
                <NavLink href="/about">About</NavLink>
              </span>
            </>
          ) : (
            status === "unauthenticated" && (
              <>
                {/* On phones About lives in the footer, to keep the header on one line */}
                <span className="hidden sm:contents">
                  <NavLink href="/about">About</NavLink>
                </span>
                <NavLink href="/login">Log in</NavLink>
              </>
            )
          )}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          {loggedIn && (
            <>
              <Link
                href="/profile"
                title={userName}
                aria-label={`Your profile, ${userName}`}
                className="hidden size-9 place-items-center rounded-md bg-slate-200 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-safelight sm:grid dark:bg-tray dark:text-silver dark:hover:bg-slate-800"
              >
                {initialsOf(userName)}
              </Link>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: `${getBaseUrl()}/` })}
                className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-safelight dark:text-fog dark:hover:bg-tray dark:hover:text-silver"
              >
                <LogOut className="size-4" aria-hidden />
                <span className="hidden sm:inline">Log out</span>
                <span className="sr-only sm:hidden">Log out</span>
              </button>
            </>
          )}
          {status === "unauthenticated" && pathname !== "/register" && (
            <Link
              href="/register"
              className="whitespace-nowrap rounded-md bg-safelight px-3 py-2 text-sm font-semibold text-white sm:px-4 transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
            >
              Start sharing
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
