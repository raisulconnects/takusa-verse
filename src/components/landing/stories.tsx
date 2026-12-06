import Link from "next/link";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { ALL_CREDITS, PHOTOS, photoUrl } from "./photos";
import { CLIPS, CLIP_CREDITS } from "./clips";
import { Play } from "lucide-react";

// Ideas for what to write, not made-up posts
const IDEAS = [
  { title: "The trip", body: "Where you went, what the light was doing, and what you'd shoot differently next time." },
  { title: "The one that got away", body: "The frame you missed, or the one that was almost right. Everyone has one." },
];

export function Stories() {
  return (
    <section aria-labelledby="stories-title" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="max-w-2xl">
        <h2 id="stories-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
          Write about it too.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          Stories sit next to photos. Post one with pictures or without: a trip, a
          piece of gear, the shot that almost worked.
        </p>
      </div>

      <div className="mt-14 grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <article className="group grid overflow-hidden bg-slate-100 sm:grid-cols-2 dark:bg-tray">
          <div className="aspect-[4/3] overflow-hidden sm:aspect-auto">
            <DevelopImage
              src={photoUrl(PHOTOS.camera.id, 640, 560)}
              alt={PHOTOS.camera.alt}
              width={640}
              height={560}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center gap-3 p-7">
            <h3 className="text-xl font-semibold text-slate-900 dark:text-silver">The gear</h3>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Why you still carry the old rangefinder, or the cheap lens that changed how
              you see.
            </p>
          </div>
        </article>

        <ul className="grid gap-8">
          {IDEAS.map((idea) => (
            <li key={idea.title} className="border-t border-slate-300 pt-5 dark:border-slate-700">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-silver">{idea.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{idea.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// The end of the roll: three frames from the page lead up to one that hasn't
// been exposed yet, and that one is the visitor's.
const sprockets =
  "h-3 bg-[length:22px_12px] bg-repeat-x [background-image:radial-gradient(ellipse_4px_3.5px_at_center,rgb(230_223_212/0.8)_96%,transparent_100%)]";

const buttonClass =
  "inline-block rounded-md bg-safelight px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver";

export function Closing({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section aria-labelledby="closing-title" className="relative overflow-hidden bg-umber">
      <div aria-hidden className="safelight-glow absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <div className="bg-[#100c0a] px-3 py-2 sm:px-4">
          <div aria-hidden className={sprockets} />
          <div className="my-2 grid gap-3 sm:gap-4 md:grid-cols-[repeat(3,minmax(0,0.62fr))_1.9fr] md:items-stretch">
            {/* Frames 34–36: a photo, a clip and a story, already on the roll */}
            <div aria-hidden className="grid grid-cols-3 gap-3 sm:gap-4 md:contents">
              <div className="flex flex-col">
                <div className="aspect-[4/5] overflow-hidden md:aspect-auto md:flex-1">
                  <DevelopImage
                    src={photoUrl(PHOTOS.sunset.id, 300, 380)}
                    alt=""
                    width={300}
                    height={380}
                    className="h-full w-full object-cover"
                  />
                </div>
                <p className="film-edge mt-1.5 text-[11px] text-amber-400/70">▸ 34</p>
              </div>
              <div className="flex flex-col">
                <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:flex-1">
                  <DevelopImage
                    src={CLIPS.waves.poster}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-2 bottom-2 grid size-7 place-items-center rounded-full bg-safelight/90 text-white">
                    <Play className="ml-px size-3.5" />
                  </span>
                </div>
                <p className="film-edge mt-1.5 text-[11px] text-amber-400/70">▸ 35</p>
              </div>
              <div className="flex flex-col">
                <div className="flex aspect-[4/5] flex-col justify-end bg-baryta p-3 md:aspect-auto md:flex-1">
                  <p className="text-[11px] leading-snug text-slate-700 sm:text-xs">
                    &ldquo;We set out to find the river and were lost within ten
                    minutes&hellip;&rdquo;
                  </p>
                </div>
                <p className="film-edge mt-1.5 text-[11px] text-amber-400/70">▸ 36</p>
              </div>
            </div>

            {/* Frame 37: not exposed yet */}
            <div className="flex flex-col">
              <div className="flex flex-1 flex-col justify-center gap-7 border border-dashed border-silver/25 bg-[#1a1411] px-6 py-12 sm:px-10">
                <h2 id="closing-title" className="display text-5xl text-silver sm:text-6xl">
                  The next frame is yours.
                </h2>
                <div>
                  <Link href={loggedIn ? "/public-feed" : "/register"} className={buttonClass}>
                    {loggedIn ? "Share what happened" : "Create an account"}
                  </Link>
                </div>
              </div>
              <p aria-hidden className="film-edge mt-1.5 text-[11px] text-amber-400/70">▸ 37</p>
            </div>
          </div>
          <div aria-hidden className={sprockets} />
        </div>

        <details className="group mt-12 max-w-3xl text-xs leading-relaxed text-fog">
          <summary className="cursor-pointer list-none rounded-sm focus-visible:outline-2 focus-visible:outline-safelight [&::-webkit-details-marker]:hidden">
            Photos from Unsplash and videos from Pexels.{" "}
            <span className="underline underline-offset-2 group-open:hidden">See credits</span>
            <span className="hidden underline underline-offset-2 group-open:inline">Hide credits</span>
          </summary>
          <p className="mt-3">
            Photos by {ALL_CREDITS.slice(0, -1).join(", ")} and {ALL_CREDITS.at(-1)}. Videos
            by {CLIP_CREDITS.slice(0, -1).join(", ")} and {CLIP_CREDITS.at(-1)}.
          </p>
        </details>
      </div>
    </section>
  );
}
