"use client";

// Adapted from Portfolio Gallery by isaiahbjork, from 21st.dev:
// https://21st.dev/@isaiahbjork/components/portfolio-gallery
//
// Changes from the original: it shows a member's pinned photo posts at the
// foot of their profile, under a heading of its own; motion/react instead of
// framer-motion; photos with square corners as prints, and the post's own
// colour behind each one while it loads; the fan is built from at most six
// prints, so the overlap and lift suit that; phones get a row you swipe
// through instead of an endless marquee; it can be used with the keyboard;
// and reduced motion skips the entrance and the lift.

import { motion, useReducedMotion } from "motion/react";
import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type FeaturedPrint = {
  id: string;
  src: string;
  alt: string;
  color?: string;
  title?: string;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

export function FeaturedStrip({
  prints,
  onOpen,
  className,
}: {
  prints: FeaturedPrint[];
  onOpen: (index: number) => void;
  className?: string;
}) {
  const [lifted, setLifted] = useState<number | null>(null);
  const [ringed, setRinged] = useState<number | null>(null); // keyboard focus
  const [entered, setEntered] = useState(false);
  const reduceMotion = useReducedMotion();
  if (!prints.length) return null;

  const middle = Math.floor(prints.length / 2);

  return (
    <div className={className}>
      {/* From tablets up: prints fanned out in 3D, overlapping, the middle
          one highest. The one under the pointer (or focus) rises a little. */}
      {/* Tall enough for a raised print; clipped only along the bottom, where
          the prints slide in from */}
      <div className="relative hidden h-[330px] [clip-path:inset(-100px_-100px_0_-100px)] md:block">
        <ul aria-hidden className="pointer-events-none flex h-full items-end justify-center -space-x-40 pb-1 lg:-space-x-44" style={{ perspective: "2400px" }}>
          {prints.map((print, index) => {
            const stagger = 70 - Math.abs(index - middle) * 18;
            const isLifted = lifted === index;

            return (
              <motion.li
                key={print.id}
                style={{ zIndex: isLifted ? prints.length + 1 : prints.length - index }}
                initial={reduceMotion ? false : { rotateY: -40, y: 160, opacity: 0 }}
                animate={{ rotateY: -40, y: isLifted && !reduceMotion ? -stagger - 28 : -stagger, opacity: 1 }}
                transition={
                  lifted === null && !entered
                    ? { duration: 0.25, delay: index * 0.05, ease: [0.25, 0.1, 0.25, 1] }
                    : { type: "spring", stiffness: 260, damping: 30 }
                }
                onAnimationComplete={() => setEntered(true)}
                className="shrink-0"
              >
                <div
                  className={cn(
                    "aspect-[3/2] w-72 overflow-hidden rounded-[3px] shadow-[18px_0_24px_rgb(0_0_0/0.35)] lg:w-80",
                    ringed === index && "outline-2 outline-offset-2 outline-safelight",
                  )}
                  style={{ backgroundColor: print.color }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- transformed in 3D; next/image adds nothing here */}
                  <img src={print.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </div>
              </motion.li>
            );
          })}
        </ul>

        {/* What you point at and click: one fixed slice per print, lined up
            with it. They don't move when a print rises, so the hover can't
            jump to the print behind and back. */}
        <ul className="absolute inset-0">
          {prints.map((print, index) => (
            <li
              key={print.id}
              // The outer slices reach out to the edges of the tilted prints
              className="absolute inset-y-0 [--step:8rem] left-[calc(50%+var(--slot)*var(--step)-var(--step)/2-var(--out-l))] w-[calc(var(--step)+var(--out-l)+var(--out-r))] lg:[--step:9rem]"
              style={
                {
                  "--slot": index - (prints.length - 1) / 2,
                  "--out-l": index === 0 ? "3rem" : "0rem",
                  "--out-r": index === prints.length - 1 ? "3rem" : "0rem",
                } as CSSProperties
              }
            >
              <button
                type="button"
                onClick={() => onOpen(index)}
                onPointerEnter={() => setLifted(index)}
                onPointerLeave={() => setLifted((current) => (current === index ? null : current))}
                onFocus={(e) => {
                  setLifted(index);
                  if (e.currentTarget.matches(":focus-visible")) setRinged(index);
                }}
                onBlur={() => {
                  setLifted(null);
                  setRinged(null);
                }}
                aria-label={`Open ${print.title || print.alt}`}
                className="block h-full w-full cursor-pointer outline-none"
              />
            </li>
          ))}
        </ul>
      </div>

      {/* Phones: a row to swipe through, each print snapping into place */}
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:hidden">
        {prints.map((print, index) => (
          <li key={print.id} className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => onOpen(index)}
              aria-label={`Open ${print.title || print.alt}`}
              className={cn("block aspect-[3/2] w-64 overflow-hidden rounded-[3px]", focusRing)}
              style={{ backgroundColor: print.color }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- matches the fan above */}
              <img src={print.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
