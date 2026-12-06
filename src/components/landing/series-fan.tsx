"use client";

import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { MessageCircle } from "lucide-react";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { cn } from "@/lib/utils";
import { SERIES, photoUrl } from "./photos";

// Comments pinned to the spread prints, like notes taped to a wall.
// Positions are in card widths from the centre of the fan (see --cw below).
const NOTES = [
  { text: "Where is this? Adding it to my list.", x: -1.25, top: "4%", tilt: -4 },
  { text: "3 of 5 is the one. Print it.", x: 0.05, top: "-9%", tilt: 3 },
  { text: "The light in the last one!", x: 0.42, top: "74%", tilt: -2 },
];

function Note({
  text,
  x,
  top,
  tilt,
  index,
  progress,
}: (typeof NOTES)[number] & { index: number; progress: MotionValue<number> }) {
  // Notes arrive once the fan has nearly finished spreading, one after another
  const start = 0.7 + index * 0.08;
  const opacity = useTransform(progress, [start, Math.min(start + 0.15, 1)], [0, 1]);
  const lift = useTransform(progress, [start, Math.min(start + 0.15, 1)], [8, 0]);

  return (
    <motion.li
      style={{ opacity, y: lift, rotate: tilt, left: `calc(50% + ${x} * var(--cw))`, top }}
      className={cn(
        "absolute z-10 w-[min(36vw,11.5rem)] bg-[#fbf9f5] px-3 py-2.5 text-umber shadow-[0_10px_24px_-14px_rgb(0_0_0/0.8)] dark:bg-[#e3dbcf]",
        // A strip of tape holding it up
        "before:absolute before:-top-2 before:left-1/2 before:h-4 before:w-12 before:-translate-x-1/2 before:-rotate-3 before:bg-amber-300/45",
      )}
    >
      <p className="flex gap-2 text-[11px] leading-snug sm:text-xs">
        <MessageCircle aria-hidden className="mt-px size-3.5 shrink-0 text-safelight" />
        <span>{text}</span>
      </p>
    </motion.li>
  );
}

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
      className="absolute left-1/2 top-0 w-(--cw) -translate-x-1/2 origin-bottom"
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
            Show it to people who care.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            People step through your frames one by one, then leave a comment: where
            it was, which one they&apos;d print, what they&apos;d shoot there.
          </p>
        </div>

        <div
          className="relative mx-auto mt-6 h-[min(62vw,26rem)] w-full max-w-2xl [--cw:min(30vw,14rem)]"
        >
          <ul aria-label={`A series of ${SERIES.length} photos from one trip`} className="absolute inset-0">
            {SERIES.map((_, i) => (
              <Frame key={i} index={i} total={SERIES.length} progress={progress} />
            ))}
          </ul>
          <ul aria-label="Comments people left on the series" className="absolute inset-0">
            {NOTES.map((note, i) => (
              <Note key={note.text} {...note} index={i} progress={progress} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
