import Link from "next/link";
import { ImageStreamHero } from "@/components/ui/image-stream-hero";
import { HERO_PHOTOS, photoUrl } from "./photos";

const images = HERO_PHOTOS.map((p) => ({ src: photoUrl(p.id, 360, 500), alt: p.alt }));

export function Hero({ loggedIn }: { loggedIn: boolean }) {
  return (
    <ImageStreamHero
      images={images}
      cards={10}
      speed={34}
      axis={52}
      className="h-[calc(100svh-4rem)] min-h-[560px] w-full bg-umber"
    >
      {/* Keep the edges and the text areas dark, so the photos glow from the
          centre like prints under a safelight */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, var(--color-umber) 0%, rgb(27 21 18 / 0.75) 16%, transparent 34%, transparent 70%, rgb(27 21 18 / 0.85) 88%, var(--color-umber) 100%)",
        }}
      />
      <div aria-hidden className="safelight-glow pointer-events-none absolute inset-x-0 top-0 h-2/3" />

      <div className="relative z-10 flex h-full flex-col items-center justify-between px-6 pt-10 pb-12 text-center sm:pt-14">
        <h1 className="display text-silver max-w-5xl text-[clamp(3rem,7.5vw,6.5rem)]">
          The photos, and the story behind them.
        </h1>

        <div className="flex max-w-xl flex-col items-center gap-6">
          <p className="text-base leading-relaxed text-silver/85 sm:text-lg">
            Takusa Verse is a community for photographers. Post up to ten photos or a
            clip, tag it, and write about what happened.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {loggedIn ? (
              <Link
                href="/public-feed"
                className="rounded-md bg-safelight px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
              >
                Go to your feed
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="rounded-md bg-safelight px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
                >
                  Start sharing
                </Link>
                <Link
                  href="/login"
                  className="rounded-md px-6 py-3 text-sm font-semibold text-silver ring-1 ring-silver/30 transition-colors hover:bg-silver/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </ImageStreamHero>
  );
}
