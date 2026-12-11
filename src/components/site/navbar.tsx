"use client";

import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { LogoCompact } from "@/components/site/logo";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { LogOut, Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/Providers/ThemeProvider";
import { PillNav } from "@/components/site/pill-nav";
import { PhoneMenu } from "@/components/site/phone-menu";
import { getBaseUrl } from "../../../lib/getBaseUrl";

// The wordmark: a small safelight lamp beside the name
function Wordmark({ href }: { href: string }) {
  return (
    <Link
      href={href}
      aria-label="Takusa Verse home"
      className="shrink-0 rounded-sm transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-safelight"
    >
      {/* The full logo was too big here: the symbol and "takusa" only */}
      <LogoCompact className="w-[108px]" />
    </Link>
  );
}

// The current page's link: an exact match, or a page under it
const isCurrent = (pathname: string, href: string) =>
  pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

type NavItem = { label: string; href: string };

// The current item's href, or "" on pages outside the menu
const currentHref = (pathname: string, items: NavItem[]) =>
  items.find((item) => isCurrent(pathname, item.href))?.href ?? "";

// Wider screens: the links, a red fill rising through one as you hover it
// and a small red dot under the current page
// The colours come from CSS, which knows the theme before the first paint
// (the theme in React state is only read after the page loads)
function MainNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <PillNav
      items={items}
      activeHref={currentHref(pathname, items)}
      linkComponent={Link}
      collapse="never"
      surface="none"
      itemStyle="plain"
      hoverEffect="fill"
      indicator="dot"
      highlightColor="#c0392b"
      highlightTextColor="#ffffff"
      size="md"
      className="[--nav-ink:#1b1512] dark:[--nav-ink:#e6dfd4]"
      style={
        {
          "--pn-strong": "var(--nav-ink)",
          "--pn-text": "color-mix(in srgb, var(--nav-ink) 64%, transparent)",
          "--pn-ring": "#c0392b",
        } as React.CSSProperties
      }
    />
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


export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const loggedIn = status === "authenticated";
  const userName = session?.user?.name || "You";
  const logOut = () => signOut({ callbackUrl: `${getBaseUrl()}/` });

  const navItems: NavItem[] | null = loggedIn
    ? [
        { label: "Explore", href: "/explore" },
        { label: "Profile", href: "/profile" },
        { label: "About", href: "/about" },
      ]
    : status === "unauthenticated"
      ? [
          { label: "About", href: "/about" },
          { label: "Log in", href: "/login" },
        ]
      : null; // still checking the session

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-slate-200/80 bg-baryta/90 backdrop-blur-md dark:border-white/[0.06] dark:bg-umber/90">
      {/* Under 380px (small phones) the padding and gaps tighten, so the row fits */}
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 min-[380px]:px-5 sm:gap-4 sm:px-6">
        <Wordmark href={loggedIn ? "/explore" : "/"} />

        {/* Phones get these links from the menu button instead */}
        <div className="hidden min-w-0 sm:block">{navItems && <MainNav items={navItems} />}</div>

        <div className="flex items-center gap-1 min-[380px]:gap-1.5 sm:gap-2">
          <ThemeToggle />
          {loggedIn && (
            <>
              <Link
                href="/profile"
                title={userName}
                aria-label={`Your profile, ${userName}`}
                className="hidden rounded-md transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight sm:block"
              >
                <Avatar
                  name={userName}
                  src={(session?.user as { avatar?: string | null } | undefined)?.avatar}
                  colorKey={(session?.user as { id?: string } | undefined)?.id}
                  className="size-9 text-xs"
                />
              </Link>
              {/* On phones, log out is in the menu */}
              <button
                type="button"
                onClick={logOut}
                className="hidden items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-safelight sm:flex dark:text-fog dark:hover:bg-tray dark:hover:text-silver"
              >
                <LogOut className="size-4" aria-hidden />
                Log out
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
          {navItems && (
            <PhoneMenu
              className="sm:hidden"
              items={navItems}
              activeHref={currentHref(pathname, navItems)}
              footer={
                loggedIn && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="film-edge min-w-0 truncate text-sm text-slate-500 dark:text-fog">
                      Signed in as {userName}
                    </span>
                    <button
                      type="button"
                      onClick={logOut}
                      className="flex shrink-0 items-center gap-2 rounded-md px-2.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:text-safelight focus-visible:outline-2 focus-visible:outline-safelight dark:text-silver"
                    >
                      <LogOut className="size-4" aria-hidden />
                      Log out
                    </button>
                  </div>
                )
              }
            />
          )}
        </div>
      </div>
    </header>
  );
}
