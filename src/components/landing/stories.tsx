import Link from "next/link";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { PHOTOS, photoUrl } from "./photos";
import { CLIPS } from "./clips";
import { Play } from "lucide-react";

// What a written story looks like: a short magazine-style spread, printed on
// paper in both themes. Labelled as an example, not a member's post.
export function Stories() {
  return (
    <section aria-labelledby="stories-title" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="max-w-2xl">
        <h2 id="stories-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
          Write about it too.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          Stories sit next to photos. Post one with pictures or without.
        </p>
      </div>

      <article
        aria-labelledby="story-example-title"
        className="mt-14 bg-[#fbf9f5] px-6 py-10 text-umber shadow-[0_0_0_1px_rgb(0_0_0/0.06)] dark:bg-[#d4cabb] dark:shadow-none sm:px-12 sm:py-14"
      >
        <h3
          id="story-example-title"
          className="display max-w-3xl text-4xl text-umber sm:text-5xl"
        >
          Why I still carry the old rangefinder
        </h3>

        <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem] md:items-start">
          <div className="max-w-[38rem] space-y-5 text-base leading-[1.75] text-slate-700 sm:text-[1.05rem]">
            <p className="first-letter:float-left first-letter:mt-1 first-letter:mr-3 first-letter:text-[4.4rem] first-letter:leading-[0.8] first-letter:font-extrabold first-letter:text-safelight first-letter:[font-stretch:62%]">
              When my phone died halfway up the hill, the old rangefinder at the bottom
              of my bag was the only thing still working. It had one roll in it, and
              twelve frames left.
            </p>
            <p>
              So I stopped taking pictures of everything. I waited for the fog to lift
              off the valley, for the two hikers to reach the ridge, for the light to
              hit the water just once.
            </p>
            <blockquote className="!my-9 border-l-4 border-safelight pl-6 sm:pl-8">
              <p className="display text-4xl text-umber sm:text-5xl">
                &ldquo;Twelve frames makes you choose.&rdquo;
              </p>
            </blockquote>
            <p>
              That&apos;s why this trip has twelve photos instead of four hundred. I like
              every one of them, which has never happened before.
            </p>
          </div>

          <figure>
            <div className="aspect-[4/5] overflow-hidden bg-slate-300">
              <DevelopImage
                src={photoUrl(PHOTOS.camera.id, 480, 600)}
                alt={PHOTOS.camera.alt}
                width={480}
                height={600}
                className="h-full w-full object-cover"
              />
            </div>
            <figcaption className="mt-2 text-xs text-slate-500">
              The rangefinder, with twelve frames left.
            </figcaption>
          </figure>
        </div>

      </article>

      <p className="mt-6 text-sm text-slate-500 dark:text-fog">
        Other things people write about: the trip itself, the shot that got away, the
        cheap lens that changed how they see.
      </p>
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
                <div className="relative aspect-[4/5] overflow-hidden md:aspect-auto md:flex-1">
                  <DevelopImage
                    src={photoUrl(PHOTOS.hooded.id, 300, 380)}
                    alt=""
                    width={300}
                    height={380}
                    className="h-full w-full object-cover"
                  />
                  {/* A line of the story it belongs to, printed over the photo */}
                  <div className="absolute inset-x-0 bottom-0 hidden bg-gradient-to-t from-black/80 via-black/50 to-transparent px-3 pt-10 pb-3 md:block">
                    <p className="text-[11px] leading-snug text-white sm:text-xs">
                      &ldquo;We set out to find the river and were lost within ten
                      minutes&hellip;&rdquo;
                    </p>
                  </div>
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

      </div>
    </section>
  );
}
