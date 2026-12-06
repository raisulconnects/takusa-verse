import HoverPlayCard from "@/components/ui/hover-play-card";
import { CLIPS } from "./clips";

// The sheet above holds stills; this strip holds the moments that move.
// Frame numbers carry on from the contact sheet's.
const FRAMES = [
  { clip: CLIPS.rain, frame: "21", shape: "aspect-[4/5]", position: "50% 50%" },
  // The wide middle clip plays on its own whenever it is on screen
  { clip: CLIPS.waves, frame: "22", shape: "aspect-[4/5] md:aspect-video", position: "50% 50%", autoplay: true },
  { clip: CLIPS.traffic, frame: "23", shape: "aspect-[4/5]", position: "62% 50%" },
];

// A row of sprocket holes, drawn in CSS. Light, as if lit from behind
const sprockets =
  "h-3 bg-[length:22px_12px] bg-repeat-x [background-image:radial-gradient(ellipse_4px_3.5px_at_center,rgb(230_223_212/0.8)_96%,transparent_100%)]";

export function ClipStrip() {
  return (
    <section aria-labelledby="clips-title" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="max-w-2xl">
        <h2 id="clips-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
          Some moments move.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          Some things a photo can&rsquo;t keep: the rain on the glass, the waves coming
          in, the count down to green.
        </p>
      </div>

      <figure className="mt-14 bg-[#100c0a] px-3 py-2 sm:px-4">
        <div aria-hidden className={sprockets} />
        <ul className="my-2 grid gap-3 sm:gap-4 md:grid-cols-[1fr_2.1fr_1fr] md:items-end">
          {FRAMES.map(({ clip, frame, shape, position, autoplay }) => (
            <li key={frame}>
              <HoverPlayCard
                src={clip.src}
                poster={clip.poster}
                label={clip.alt}
                className={shape}
                videoStyle={{ objectPosition: position }}
                autoplayInView={autoplay}
              />
              <p aria-hidden className="film-edge mt-1.5 text-[11px] text-amber-400/70">
                ▸ {frame}
              </p>
            </li>
          ))}
        </ul>
        <div aria-hidden className={sprockets} />
        <figcaption className="sr-only">
          Three short clips: rain on a window at night, waves on a pebble beach, and a
          red traffic light on a street corner.
        </figcaption>
      </figure>
    </section>
  );
}
