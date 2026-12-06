"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

// A loop drawn in red grease pencil, the way photographers mark the frames
// to print on a contact sheet. It overshoots its start like a real hand-drawn
// circle. Means "this is a pick", so use it sparingly (two per screen at most).
const LOOP =
  "M 52 8 C 80 6 97 24 95 50 C 93 78 70 95 46 93 C 20 91 4 72 6 47 C 8 22 28 6 58 10 C 66 11 72 14 76 18";

export function GreaseCircle({
  className,
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  const filterId = `grease-rough-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden
      className={cn("pointer-events-none absolute overflow-visible", className)}
    >
      <motion.path
        d={LOOP}
        fill="none"
        stroke="var(--color-safelight)"
        strokeWidth={3.2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        // A little uneven, like wax on paper
        style={{ filter: `url(#${filterId})` }}
        initial={reduce ? false : { pathLength: 0, opacity: 0.6 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.9, delay, ease: [0.3, 0.7, 0.3, 1] }}
      />
      <defs>
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" />
          <feDisplacementMap in="SourceGraphic" scale="1.4" />
        </filter>
      </defs>
    </svg>
  );
}
