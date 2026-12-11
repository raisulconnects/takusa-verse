"use client";

// A column of links, each with a line before it. Links near the pointer
// light up, slide right and lengthen their line, fading with distance; the
// current one stays lit.
//
// Adapted from Line Sidebar by David Haz, from React Bits
// (https://reactbits.dev/components/line-sidebar, MIT + Commons Clause).
// Kept: the proximity effect, eased toward its target in one animation frame
// loop, and the lines with their ticks between items. Changed: real links
// (Next.js Link) instead of clickable list items, so it works with the
// keyboard and keeps the address; focus lights a link like the pointer; the
// current link comes from the page, not from clicks; colours from the site's
// theme, with the index printed like a frame number; and it sits still
// with reduced motion.

import Link from "next/link";
import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type LineSidebarItem = { key: string; label: ReactNode; href: string };

const smooth = (p: number) => p * p * (3 - 2 * p);

export function LineSidebar({
  items,
  activeKey,
  label,
  proximityRadius = 70,
  maxShift = 10,
  markerLength = 28,
  smoothing = 100, // ms
  className,
}: {
  items: LineSidebarItem[];
  activeKey: string;
  label: string;
  proximityRadius?: number;
  maxShift?: number;
  markerLength?: number;
  smoothing?: number;
  className?: string;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const targets = useRef<number[]>([]);
  const current = useRef<number[]>([]);
  const focused = useRef<number | null>(null);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const activeIndex = items.findIndex((item) => item.key === activeKey);
  const activeRef = useRef(activeIndex);
  activeRef.current = activeIndex;

  // Eases every item's --effect toward its target, frame-rate independent,
  // so colour, shift and line length move together
  const frame = useCallback(
    (now: number) => {
      const dt = Math.min((now - last.current) / 1000, 0.05);
      last.current = now;
      const k = 1 - Math.exp(-dt / (Math.max(smoothing, 1) / 1000));
      let moving = false;
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const lit = i === activeRef.current || i === focused.current ? 1 : 0;
        const target = Math.max(targets.current[i] || 0, lit);
        const cur = current.current[i] || 0;
        const next = cur + (target - cur) * k;
        const settled = Math.abs(target - next) < 0.0015;
        current.current[i] = settled ? target : next;
        el.style.setProperty("--effect", current.current[i].toFixed(4));
        if (!settled) moving = true;
      });
      raf.current = moving ? requestAnimationFrame(frame) : null;
    },
    [smoothing],
  );

  const start = useCallback(() => {
    if (raf.current != null) cancelAnimationFrame(raf.current);
    // With reduced motion, jump straight to the end
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      itemRefs.current.forEach((el, i) => {
        if (!el) return;
        const lit = i === activeRef.current || i === focused.current ? 1 : 0;
        current.current[i] = Math.max(targets.current[i] || 0, lit);
        el.style.setProperty("--effect", String(current.current[i]));
      });
      raf.current = null;
      return;
    }
    last.current = performance.now();
    raf.current = requestAnimationFrame(frame);
  }, [frame]);

  useEffect(() => {
    start();
  }, [activeIndex, start]);

  useEffect(
    () => () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  const onPointerMove = (e: React.PointerEvent<HTMLUListElement>) => {
    const list = listRef.current;
    if (!list) return;
    const y = e.clientY - list.getBoundingClientRect().top;
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const distance = Math.abs(y - (el.offsetTop + el.offsetHeight / 2));
      targets.current[i] = smooth(Math.max(0, 1 - distance / proximityRadius));
    });
    start();
  };

  const onPointerLeave = () => {
    targets.current = targets.current.map(() => 0);
    start();
  };

  return (
    <nav
      aria-label={label}
      className={cn("relative", className)}
      style={
        {
          "--marker-length": `${markerLength}px`,
          "--max-shift": `${maxShift}px`,
          paddingLeft: markerLength + 12,
        } as CSSProperties
      }
    >
      <ul ref={listRef} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} className="flex flex-col gap-4 py-1">
        {items.map((item, index) => {
          const active = index === activeIndex;
          return (
            <li
              key={item.key}
              ref={(el) => {
                itemRefs.current[index] = el;
              }}
              className={cn(
                "relative",
                // The tick between items, under the line
                "after:absolute after:top-[calc(100%+0.5rem)] after:left-[calc(-1*var(--marker-length)-12px)] after:h-px after:w-[calc(var(--marker-length)*0.5)] after:origin-left after:bg-[#cfc6ba] after:opacity-70 after:content-[''] last:after:content-none after:[transform:translateY(-50%)_scaleX(calc(0.7+var(--effect,0)*0.6))] dark:after:bg-white/15",
              )}
            >
              {/* The line: grey, turning safelight red as the link lights up */}
              <span
                aria-hidden
                className="absolute top-1/2 left-[calc(-1*var(--marker-length)-12px)] h-px w-[var(--marker-length)] origin-left [background-color:color-mix(in_srgb,var(--color-safelight)_calc(var(--effect,0)*100%),var(--line-rest))] [transform:translateY(-50%)_scaleX(calc(0.7+var(--effect,0)*0.5))] [--line-rest:#cfc6ba] dark:[--line-rest:rgb(255_255_255/0.18)]"
              />
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                onFocus={() => {
                  focused.current = index;
                  start();
                }}
                onBlur={() => {
                  if (focused.current === index) focused.current = null;
                  start();
                }}
                className={cn(
                  "relative inline-flex items-baseline gap-2 rounded-sm text-base leading-tight font-medium",
                  "[transform:translateX(calc(var(--effect,0)*var(--max-shift)))]",
                  "[color:color-mix(in_srgb,var(--text-lit)_calc(var(--effect,0)*100%),var(--text-rest))]",
                  "[--text-lit:#1b1512] [--text-rest:#7a7067] dark:[--text-lit:#e6dfd4] dark:[--text-rest:#8f857b]",
                  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-safelight",
                )}
              >
                <span className="film-edge text-xs [opacity:calc(0.6+var(--effect,0)*0.4)]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
