"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { SERIES, photoUrl } from "./photos";

// Where each frame ends up once the stack has spread: an even fan
const spreadAngle = (i: number, n: number) => (i - (n - 1) / 2) * 9;
const spreadX = (i: number, n: number) => (i - (n - 1) / 2) * 34; // % of card width

function Frame({
  index,
  total,
  progress,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const photo = SERIES[index];
  const rotate = useTransform(progress, [0, 1], [(index - 2) * 1.5, spreadAngle(index, total)]);
  const x = useTransform(progress, [0, 1], ["0%", `${spreadX(index, total)}%`]);
  const y = useTransform(progress, [0, 1], [index * -3, Math.abs(index - (total - 1) / 2) * 14]);

  return (
    <motion.li
      style={{ rotate, x, y, zIndex: index }}
      className="absolute left-1/2 top-0 w-[min(30vw,14rem)] -translate-x-1/2 origin-bottom"
    >
      <div className="bg-baryta p-2 pb-7 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.7)]">
        <div className="aspect-[4/5] overflow-hidden bg-slate-800">
          <DevelopImage
            src={photoUrl(photo.id, 480, 600)}
            alt={photo.alt}
            width={480}
            height={600}
            className="h-full w-full object-cover"
          />
        </div>
        <p aria-hidden className="film-edge mt-2 text-[11px] text-slate-500">
          {index + 1} of {total}
        </p>
      </div>
    </motion.li>
  );
}

export function SeriesFan() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // 0 when the section's top reaches the bottom of the screen, 1 by the time
  // it's centred: the stack spreads while it scrolls into view
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const spread = useTransform(scrollYProgress, [0.15, 0.95], [0, 1], { clamp: true });
  const fixed = useTransform(scrollYProgress, () => 1);
  const progress = reduce ? fixed : spread;

  return (
    <section
      ref={ref}
      aria-labelledby="series-title"
      className="overflow-hidden border-y border-slate-200 bg-slate-100/60 py-24 sm:py-32 dark:border-slate-800 dark:bg-tray/60"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 lg:grid-cols-[22rem_1fr]">
        <div>
          <h2 id="series-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
            A series, not a single shot.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            One photo shows a moment. Five in order show what happened. Open any post
            and step through the frames one by one.
          </p>
        </div>

        <ul
          aria-label={`A series of ${SERIES.length} photos from one trip`}
          className="relative mx-auto h-[min(62vw,26rem)] w-full max-w-2xl"
        >
          {SERIES.map((_, i) => (
            <Frame key={i} index={i} total={SERIES.length} progress={progress} />
          ))}
        </ul>
      </div>
    </section>
  );
}
