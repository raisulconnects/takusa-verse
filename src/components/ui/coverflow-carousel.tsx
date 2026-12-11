"use client";

// Coverflow Carousel by ruixen.ui, from 21st.dev:
// https://21st.dev/@ruixen.ui/components/coverflow-carousel
// Adapted for Takusa Verse: it starts on a given photo and reports which one
// is in the centre; a click on a side photo brings it to the centre and a
// click on the empty space around them is reported (the viewer closes);
// photos can be shown whole instead of cropped square; it only loops with 5
// or more photos (with fewer, looping faded the others out); reduced motion
// jumps instead of gliding; photos load only as they come near the centre;
// the arrow keys work from the buttons and dots too; the caption block is
// left to the caller; and the buttons and dots are in the Darkroom look.

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

// Fewer than this and looping round would hide the neighbours
const LOOP_MIN = 5;

// A press that moves less than this is a click, not a drag
const CLICK_SLOP = 6;

export interface CoverflowSlide {
  src: string;
  alt: string;
  /** Shown behind the photo while it loads */
  color?: string;
}

export interface CoverflowCarouselProps {
  slides: CoverflowSlide[];
  /** The slide in the centre at first */
  startIndex?: number;
  /** Called when a different slide reaches the centre */
  onSelect?: (index: number) => void;
  /** A click on the empty space around the cards */
  onBackgroundClick?: () => void;
  /** "contain" shows each photo whole inside its square; "cover" fills it */
  fit?: "cover" | "contain";
  /** Degrees the first neighbour tilts. */
  rotate?: number;
  /** How far the first neighbour recedes, as a fraction of card width. */
  depth?: number;
  /** Viewer distance as a multiple of card width — smaller is a wider lens. */
  perspective?: number;
  /** Exponent on distance. Below 1 the rake eases off as cards travel out. */
  falloff?: number;
  /** Opacity lost per step from the centre. */
  fade?: number;
  /** Any CSS length. Everything else is derived from it, so the rake scales. */
  cardWidth?: string;
  /** Space between cards, as a fraction of card width. */
  gap?: number;
  loop?: boolean;
  showPagination?: boolean;
  showNavigation?: boolean;
  /** Focus the carousel when it mounts, so the arrow keys work at once */
  autoFocus?: boolean;
  /** Names the carousel for assistive tech. */
  label?: string;
  className?: string;
  /** Classes for the strip the cards move in, e.g. its padding */
  frameClassName?: string;
  cardClassName?: string;
}

export function CoverflowCarousel({
  slides,
  startIndex = 0,
  onSelect,
  onBackgroundClick,
  fit = "cover",
  rotate = 44,
  depth = 0.6,
  perspective = 3,
  falloff = 0.56,
  fade = 0.1,
  cardWidth = "clamp(148px, 22vw, 260px)",
  gap = 0.05,
  loop: loopWanted = true,
  showPagination = false,
  showNavigation = false,
  autoFocus = false,
  label = "Cover carousel",
  className,
  frameClassName,
  cardClassName,
}: CoverflowCarouselProps) {
  const count = slides.length;
  const loop = loopWanted && count >= LOOP_MIN;
  const reduceMotion = useReducedMotion();

  const frameRef = React.useRef<HTMLDivElement>(null);
  const cardRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  /** Fractional card index at the centre. The single source of truth. */
  const posRef = React.useRef(startIndex);
  /** Where the current settle is headed. Stepping off `pos` instead would
      swallow a keypress that lands mid-flight, before the round-off moves. */
  const targetRef = React.useRef(startIndex);
  const widthRef = React.useRef(0);
  const rafRef = React.useRef<number | null>(null);
  const dragRef = React.useRef<{
    id: number;
    x: number;
    y: number;
    moved: number;
    pos: number;
    v: number;
    t: number;
  } | null>(null);

  const [selected, setSelected] = React.useState(startIndex);

  // Steps between two cards, the short way round when looping
  const stepsBetween = React.useCallback(
    (a: number, b: number) => {
      const d = Math.abs(a - b);
      return loop ? Math.min(d, count - d) : d;
    },
    [count, loop],
  );
  // Photos load as they come within two steps of the centre, and stay loaded
  const [near, setNear] = React.useState<Set<number>>(
    () => new Set(slides.map((_, i) => i).filter((i) => stepsBetween(i, startIndex) <= 2)),
  );
  React.useEffect(() => {
    setNear((prev) => {
      const next = new Set(prev);
      for (let i = 0; i < count; i++) if (stepsBetween(i, selected) <= 2) next.add(i);
      return next.size === prev.size ? prev : next;
    });
  }, [count, selected, stepsBetween]);

  // Tell the caller whenever the centre changes
  const onSelectRef = React.useRef(onSelect);
  onSelectRef.current = onSelect;
  React.useEffect(() => {
    onSelectRef.current?.(selected);
  }, [selected]);

  /** Nearest whole card, folded back into 0..count-1. */
  const indexAt = React.useCallback(
    (pos: number) => ((Math.round(pos) % count) + count) % count,
    [count],
  );

  // Paint straight to the DOM. Sixty state updates a second would re-render
  // every card for numbers React never needs to see.
  const paint = React.useCallback(() => {
    const width = widthRef.current;
    if (!width) return;
    const pitch = width * (1 + gap);
    const pos = posRef.current;

    cardRefs.current.forEach((card, index) => {
      if (!card) return;

      // Fold the distance into the shorter way round the ring. This is the
      // whole looping mechanism — no cloned nodes, no shuffling the DOM.
      let offset = index - pos;
      if (loop) {
        offset = ((offset % count) + count) % count;
        if (offset > count / 2) offset -= count;
      }

      const distance = Math.abs(offset);
      // Both the tilt and the recession ease off as cards travel out —
      // doubling the distance adds only about half again as much of each.
      // A linear ramp folds the second card shut; this keeps it readable.
      const ramp = Math.pow(distance, falloff);
      // Capped short of edge-on so a far card never turns its back.
      const tilt = Math.min(rotate * ramp, 82) * Math.sign(offset);

      card.style.transform =
        `translateX(calc(-50% + ${offset * pitch}px)) ` +
        `translateZ(${-depth * width * ramp}px) rotateY(${-tilt}deg)`;

      // A card is teleported across the ring at exactly half a turn out, so it
      // has to be gone by then or the jump is visible.
      const edge = loop ? Math.min(1, Math.max(0, count / 2 - distance)) : 1;
      card.style.opacity = String(Math.max(0, 1 - fade * distance) * edge);
      card.style.zIndex = String(100 - Math.round(distance));
    });
  }, [count, depth, fade, falloff, gap, loop, rotate]);

  const settle = React.useCallback(
    (target: number) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      targetRef.current = target;
      setSelected(indexAt(target));

      // Reduced motion: no glide, straight there
      if (reduceMotion) {
        posRef.current = target;
        paint();
        rafRef.current = null;
        return;
      }

      const step = () => {
        const remaining = target - posRef.current;
        if (Math.abs(remaining) < 0.0004) {
          posRef.current = target;
          paint();
          rafRef.current = null;
          return;
        }
        // Exponential ease-out, not a spring. Swap in a spring only if the
        // settle needs overshoot.
        posRef.current += remaining * 0.16;
        paint();
        rafRef.current = requestAnimationFrame(step);
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [indexAt, paint, reduceMotion],
  );

  const clamp = React.useCallback(
    (pos: number) => (loop ? pos : Math.max(0, Math.min(count - 1, pos))),
    [count, loop],
  );

  const goTo = React.useCallback(
    (index: number) => {
      // Take the shorter way round rather than unwinding the whole ring.
      const target = loop ? index + Math.round((targetRef.current - index) / count) * count : index;
      settle(clamp(target));
    },
    [clamp, count, loop, settle],
  );

  const nudge = React.useCallback(
    (by: number) => settle(clamp(Math.round(targetRef.current) + by)),
    [clamp, settle],
  );

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    targetRef.current = posRef.current;
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      moved: 0,
      pos: posRef.current,
      v: 0,
      t: performance.now(),
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    // Any direction: a long vertical drag isn't a click either
    drag.moved = Math.max(drag.moved, Math.hypot(event.clientX - drag.x, event.clientY - drag.y));

    const pitch = widthRef.current * (1 + gap);
    if (!pitch) return;

    const now = performance.now();
    const previous = posRef.current;
    posRef.current = clamp(drag.pos - (event.clientX - drag.x) / pitch);
    // Cards per second, for the throw.
    drag.v = ((posRef.current - previous) / Math.max(now - drag.t, 1)) * 1000;
    drag.t = now;

    const index = indexAt(posRef.current);
    if (index !== selected) setSelected(index);
    paint();
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;

    // Barely moved: a click. On a side card, bring it to the centre; on the
    // empty space around the cards, tell the caller.
    if (event.type === "pointerup" && drag.moved < CLICK_SLOP) {
      const hit = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-cf-index]");
      if (hit) {
        goTo(Number(hit.dataset.cfIndex));
      } else {
        settle(clamp(Math.round(drag.pos)));
        onBackgroundClick?.();
      }
      return;
    }

    // Let a flick carry, but never more than two cards.
    const carried = Math.max(-2, Math.min(2, drag.v * 0.18));
    settle(clamp(Math.round(posRef.current + carried)));
  };

  // Card width drives pitch, depth and perspective, so it is the only thing
  // worth measuring — and only when the box actually changes.
  useIsoLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const measure = () => {
      const card = cardRefs.current[0];
      if (!card) return;
      widthRef.current = card.offsetWidth;
      paint();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [paint]);

  // One frame later: a dialog opening around the carousel moves focus to
  // its first button after this effect runs
  React.useEffect(() => {
    if (!autoFocus) return;
    const id = requestAnimationFrame(() => frameRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(id);
  }, [autoFocus]);

  React.useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const navButton =
    "absolute top-1/2 z-[200] hidden size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-md bg-black/40 text-silver/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight disabled:pointer-events-none disabled:opacity-0 sm:grid";

  return (
    <div
      className={cn("w-full", className)}
      style={{ ["--cf-card" as string]: cardWidth }}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      // Here, not on the strip, so the keys still work after a click on an
      // arrow button or a dot
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          nudge(-1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          nudge(1);
        } else if (event.key === "Home") {
          event.preventDefault();
          goTo(0);
        } else if (event.key === "End") {
          event.preventDefault();
          goTo(count - 1);
        }
      }}
    >
      <div className="relative">
        <div
          ref={frameRef}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          // Vertical padding keeps the drop shadows clear of the overflow clip.
          className={cn(
            "overflow-hidden rounded-md py-10 outline-none focus-visible:ring-1 focus-visible:ring-safelight/40",
            count > 1 && "cursor-grab active:cursor-grabbing",
            frameClassName,
          )}
          style={{
            perspective: `calc(var(--cf-card) * ${perspective})`,
            // Horizontal drag is ours; the page keeps vertical scrolling.
            touchAction: "pan-y",
          }}
        >
          {/* Clicks pass through this layer: the side cards sit behind it in 3D,
              so it would otherwise catch every click meant for them */}
          <div
            className="pointer-events-none relative select-none"
            style={{
              height: "var(--cf-card)",
              transformStyle: "preserve-3d",
            }}
          >
            {slides.map((slide, index) => (
              <div
                key={index}
                ref={(node) => {
                  cardRefs.current[index] = node;
                }}
                data-cf-index={index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}`}
                aria-hidden={index !== selected}
                className={cn(
                  "absolute top-0 left-1/2 aspect-square will-change-transform",
                  fit === "cover"
                    ? "pointer-events-auto overflow-hidden rounded-md shadow-xl"
                    : // Only the photo takes clicks: the empty space beside it is background
                      "pointer-events-none flex items-center justify-center",
                  index !== selected && "cursor-pointer",
                  cardClassName,
                )}
                style={{
                  width: "var(--cf-card)",
                  backgroundColor: fit === "cover" ? slide.color : undefined,
                }}
              >
                {near.has(index) && (
                  // eslint-disable-next-line @next/next/no-img-element -- transformed in 3D every frame; next/image adds nothing here
                  <img
                    src={slide.src}
                    alt={slide.alt}
                    draggable={false}
                    decoding="async"
                    className={cn(
                      "select-none",
                      fit === "cover"
                        ? "h-full w-full object-cover"
                        : // The photo whole at its own shape, so its box is the photo
                          // and the shadow follows it
                          "pointer-events-auto h-auto max-h-full w-auto max-w-full rounded-sm drop-shadow-[0_18px_28px_rgb(0_0_0/0.55)]",
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {showNavigation && count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => nudge(-1)}
              disabled={!loop && selected === 0}
              className={cn(navButton, "left-3")}
            >
              <ChevronLeft aria-hidden className="size-6" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => nudge(1)}
              disabled={!loop && selected === count - 1}
              className={cn(navButton, "right-3")}
            >
              <ChevronRight aria-hidden className="size-6" />
            </button>
          </>
        )}
      </div>

      {showPagination && count > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              aria-label={`Go to photo ${index + 1}`}
              aria-current={index === selected ? "true" : undefined}
              onClick={() => goTo(index)}
              className={cn(
                "size-2 cursor-pointer rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
                index === selected ? "bg-safelight" : "bg-silver/30 hover:bg-silver/60",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
