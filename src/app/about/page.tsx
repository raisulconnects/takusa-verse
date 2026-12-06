import type { Metadata } from "next";
import Link from "next/link";
import { Credits } from "@/components/site/credits";

export const metadata: Metadata = {
  title: "About",
  description:
    "A place to share a moment the way you remember it: the photos, a clip, and the story behind it. Made by Raisul Tanna.",
  alternates: { canonical: "/about" },
};

const linkClass =
  "inline-block rounded-md px-4 py-2 text-sm font-semibold ring-1 ring-umber/25 transition-colors hover:bg-umber hover:text-baryta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

export default function About() {
  return (
    <main className="relative overflow-hidden">
      <div aria-hidden className="safelight-glow pointer-events-none absolute inset-x-0 top-0 h-[28rem]" />

      <div className="relative mx-auto max-w-3xl px-6 pt-20 pb-24 sm:pt-28">
        <h1 className="display text-6xl text-slate-900 sm:text-7xl dark:text-silver">
          About Takusa Verse
        </h1>
        <div className="mt-8 max-w-2xl space-y-5 text-lg leading-relaxed text-slate-700 dark:text-slate-300">
          <p>
            Takusa Verse is a place to share a moment the way you remember it, and to
            say what it meant to you. Tell the story behind it in your own words, with the
            photos or the clip that hold it. Then let people tell you which frame
            they&apos;d print.
          </p>
          <p>It&apos;s a small, independent project, and it&apos;s still growing.</p>
        </div>

        {/* The back of the print: where the maker writes their note */}
        <section
          aria-labelledby="maker-title"
          className="relative mt-16 bg-[#fbf9f5] px-7 py-10 text-umber shadow-[0_0_0_1px_rgb(0_0_0/0.06)] sm:px-12 sm:py-12 dark:bg-[#d4cabb] dark:shadow-none"
        >
          {/* A rubber stamp, a little crooked, the way they always were */}
          <div
            aria-hidden
            className="film-edge absolute top-6 right-6 hidden rotate-[-8deg] rounded-sm border-2 border-safelight/70 px-3 py-1.5 text-center text-[11px] leading-tight text-safelight/80 sm:block"
          >
            TAKUSA VERSE
            <br />
            SINCE 2025
          </div>

          <h2 id="maker-title" className="display text-4xl text-umber sm:text-5xl">
            Who makes it
          </h2>
          <div className="mt-6 max-w-[36rem] space-y-4 text-base leading-[1.75] text-slate-700 sm:text-[1.05rem]">
            <p>
              I&apos;m Raisul Tanna, a full stack developer. I built Takusa Verse because I
              missed the way photos used to feel: a print you could hold, a few words
              written on the back, a story someone told you while passing it across the
              table.
            </p>
            <p>
              So this place looks and works a little like an old darkroom. There&apos;s no
              rush here, and nothing to perform. Post the photos that mattered, the clip
              you keep rewatching, the story you&apos;ve only told a few people. Say it
              your way.
            </p>
            <p>
              If something you share here helps a moment last a little longer, for you or
              for someone else, then it&apos;s doing what I built it for.
            </p>
          </div>
          <p className="display mt-6 text-2xl text-umber">Raisul</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="https://github.com/raisulconnects"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              GitHub
            </a>
            <a
              href="https://linkedin.com/in/raisul-tanna"
              target="_blank"
              rel="noopener noreferrer"
              className={linkClass}
            >
              LinkedIn
            </a>
          </div>
        </section>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-slate-200 pt-8 dark:border-white/[0.08]">
          <p className="max-w-md text-slate-600 dark:text-slate-300">
            Curious what&apos;s under the hood? There&apos;s a page about how Takusa Verse is
            built.
          </p>
          <Link
            href="/about/how-its-built"
            className="rounded-md bg-safelight px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
          >
            How it&apos;s built
          </Link>
        </div>

        <Credits className="mt-16" />
      </div>
    </main>
  );
}
