"use client";

// Content that develops as it scrolls into view, like a print in the
// developer tray: it starts grey, flat and too bright, then comes up to full
// colour and contrast.
//
// Adapted from Fade Content by David Haz, from React Bits
// (https://reactbits.dev/animations/fade-content, MIT + Commons Clause): its
// "develop" effect, the same filters and timing. Changed: plain CSS
// transitions and an IntersectionObserver instead of GSAP and ScrollTrigger,
// so the site needs no second animation library; it plays once; content is
// shown at once with reduced motion or without JavaScript; and the filter is
// removed when it ends, so nothing inside is left in a filtered layer.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Stage = "waiting" | "developing" | "done";

export function Develop({
  children,
  className,
  duration = 1000,
}: {
  children: ReactNode;
  className?: string;
  duration?: number; // ms
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Server and first paint: "done", so nothing is hidden before the script
  // runs. The effect below hides it only if it's still below the fold.
  const [stage, setStage] = useState<Stage>("done");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen when the page opens: leave it as it is
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;

    setStage("waiting");
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        // One frame in the waiting state first, so the change transitions
        requestAnimationFrame(() => setStage("developing"));
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      onTransitionEnd={(e) => {
        if (e.target === e.currentTarget && e.propertyName === "filter") setStage("done");
      }}
      className={cn(className)}
      style={
        stage === "waiting"
          ? { opacity: 0, filter: "grayscale(1) contrast(0.55) brightness(1.3)" }
          : stage === "developing"
            ? {
                opacity: 1,
                filter: "grayscale(0) contrast(1) brightness(1)",
                // Opacity is quicker than the colour, as in the original
                transition: `opacity ${duration * 0.5}ms cubic-bezier(0.22, 1, 0.36, 1), filter ${duration}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }
            : undefined
      }
    >
      {children}
    </div>
  );
}
