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
import { useState } from "react";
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
  const reduceMotion = useReducedMotion();
  if (!prints.length) return null;

  const middle = Math.floor(prints.length / 2);

  return (
    <div className={className}>
      {/* From tablets up: prints fanned out in 3D, overlapping, the middle
          one highest. The one under the pointer (or focus) rises. */}
      <div className="relative hidden h-[270px] overflow-hidden md:block">
        <ul className="flex h-full items-end justify-center -space-x-40 pb-1 lg:-space-x-44" style={{ perspective: "2400px" }}>
          {prints.map((print, index) => {
            const stagger = 70 - Math.abs(index - middle) * 18;
            const isLifted = lifted === index;
            const othersLifted = lifted !== null && !isLifted;
            const y = isLifted ? -95 : othersLifted ? 0 : -stagger;

            return (
              <motion.li
                key={print.id}
                style={{ zIndex: isLifted ? prints.length + 1 : prints.length - index }}
                initial={reduceMotion ? false : { rotateY: -40, y: 160, opacity: 0 }}
                animate={{ rotateY: -40, y: reduceMotion ? -stagger : y, opacity: 1 }}
                transition={{ duration: 0.25, delay: lifted === null ? index * 0.05 : 0, ease: [0.25, 0.1, 0.25, 1] }}
                className="shrink-0"
              >
                <button
                  type="button"
                  onClick={() => onOpen(index)}
                  onPointerEnter={() => setLifted(index)}
                  onPointerLeave={() => setLifted(null)}
                  onFocus={() => setLifted(index)}
                  onBlur={() => setLifted(null)}
                  aria-label={`Open ${print.title || print.alt}`}
                  className={cn(
                    "block aspect-[3/2] w-72 cursor-pointer overflow-hidden rounded-[3px] shadow-[18px_0_24px_rgb(0_0_0/0.35)] lg:w-80",
                    focusRing,
                  )}
                  style={{ backgroundColor: print.color }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- transformed in 3D; next/image adds nothing here */}
                  <img src={print.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                </button>
              </motion.li>
            );
          })}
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
