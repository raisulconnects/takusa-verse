"use client";

// The pinned photos: a straight row of prints with frame numbers.
//
// It began as Portfolio Gallery by isaiahbjork, from 21st.dev
// (https://21st.dev/@isaiahbjork/components/portfolio-gallery). The 3D fan
// was dropped, so the photos are seen whole; what's left of it is the print
// lifting toward you on hover, each one coming in a moment after the one
// before, and a row to swipe through on phones.

import { motion, useReducedMotion } from "motion/react";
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
  const reduceMotion = useReducedMotion();
  if (!prints.length) return null;

  return (
    <ul
      className={cn(
        // Phones: a row to swipe through. Wider screens: up to six in a row.
        "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none]",
        "sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6",
        className,
      )}
    >
      {prints.map((print, index) => (
        <motion.li
          key={print.id}
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: reduceMotion ? 0 : index * 0.05 }}
          className="w-56 shrink-0 snap-start sm:w-auto"
        >
          <button
            type="button"
            onClick={() => onOpen(index)}
            aria-label={`Open ${print.title || print.alt}`}
            className={cn(
              "group block w-full cursor-zoom-in text-left transition-transform duration-200 motion-safe:hover:-translate-y-1",
              focusRing,
            )}
          >
            <span
              className="block aspect-[3/2] overflow-hidden rounded-[3px] shadow-[0_10px_24px_-12px_rgb(0_0_0/0.5)] transition-shadow group-hover:shadow-[0_18px_30px_-12px_rgb(0_0_0/0.6)]"
              style={{ backgroundColor: print.color }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a sized Cloudinary copy is passed in */}
              <img src={print.src} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </span>
            <span className="film-edge mt-1.5 flex gap-2 text-xs text-slate-500 dark:text-fog">
              <span className="text-safelight/90">{String(index + 1).padStart(2, "0")}</span>
              {print.title && <span className="truncate">{print.title}</span>}
            </span>
          </button>
        </motion.li>
      ))}
    </ul>
  );
}
