import type { Metadata } from "next";
import Link from "next/link";
import { LogoSymbol } from "@/components/site/logo";

export const metadata: Metadata = {
  // Next marks a 404 noindex by itself
  title: "Page not found",
};

// Any address that doesn't exist
export default function NotFound() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="safelight-glow pointer-events-none absolute inset-x-0 top-0 h-[28rem]" />
      <div className="relative mx-auto flex max-w-2xl flex-col items-start px-5 py-24 sm:px-6 sm:py-32">
        <LogoSymbol className="size-14" />
        <p className="film-edge mt-8 text-sm tracking-widest text-slate-500 uppercase dark:text-fog">Error 404</p>
        <h1 className="display mt-2 text-6xl text-slate-900 sm:text-7xl dark:text-silver">Nothing here</h1>
        <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">
          This page doesn&apos;t exist, or it was moved. The address might have a typo.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="rounded-md bg-safelight px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
          >
            Go home
          </Link>
          <Link
            href="/explore"
            className="rounded-md px-6 py-3 text-sm font-semibold text-slate-700 ring-1 ring-slate-300 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight dark:text-silver dark:ring-white/20 dark:hover:bg-white/[0.06]"
          >
            Explore
          </Link>
        </div>
      </div>
    </main>
  );
}
