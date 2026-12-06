import Link from "next/link";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { ALL_CREDITS, PHOTOS, photoUrl } from "./photos";
import { CLIP_CREDITS } from "./clips";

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

export function Closing({ loggedIn }: { loggedIn: boolean }) {
  return (
    <section aria-labelledby="closing-title" className="relative overflow-hidden bg-umber">
      <div aria-hidden className="safelight-glow absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-6 py-24 sm:py-32">
        <h2 id="closing-title" className="display max-w-3xl text-6xl text-silver sm:text-7xl">
          {loggedIn ? "Post your next series." : "Post your first series."}
        </h2>
        <div className="mt-10">
          <Link
            href={loggedIn ? "/public-feed" : "/register"}
            className="inline-block rounded-md bg-safelight px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-silver"
          >
            {loggedIn ? "Go to your feed" : "Create an account"}
          </Link>
        </div>

        <p className="mt-20 max-w-3xl text-xs leading-relaxed text-fog">
          Photos on this page are from Unsplash, by {ALL_CREDITS.slice(0, -1).join(", ")} and{" "}
          {ALL_CREDITS.at(-1)}. Videos are from Pexels, by {CLIP_CREDITS.slice(0, -1).join(", ")} and{" "}
          {CLIP_CREDITS.at(-1)}.
        </p>
      </div>
    </section>
  );
}
