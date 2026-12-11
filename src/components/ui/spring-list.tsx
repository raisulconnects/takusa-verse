"use client";

// A list whose items spring into place one after another when it comes into
// view, and again for any item added later.
//
// The entrance is from Animated List by David Haz, from React Bits
// (https://reactbits.dev/components/animated-list, MIT + Commons Clause): its
// spring curve (a CSS linear() easing), its "slide" pose and its stagger,
// started when the list scrolls into view. The rest of it (a selectable
// listbox with hover selection, a selection ring, arrow keys and its own
// scroll box) doesn't suit a list of comments, so it isn't used. With
// reduced motion items only fade.

import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SPRING =
  "linear(0, 0.0603, 0.2033, 0.3821, 0.5633, 0.7258, 0.8584, 0.9574, 1.0242, 1.0634, 1.0809, 1.0828, 1.0747, 1.0613, 1.046, 1.0313, 1.0186, 1.0085, 1.0012, 0.9965, 0.994, 0.9931, 0.9933, 0.9941, 0.9953, 0.9966, 0.9978, 0.9988, 1)";

export function SpringList({
  children,
  className,
  itemClassName,
  stagger = 0.05, // seconds between items
  label,
}: {
  children: ReactNode;
  className?: string;
  itemClassName?: string;
  stagger?: number;
  label?: string;
}) {
  const ref = useRef<HTMLUListElement>(null);
  // Items shown so far, by key, each with the delay it came in with. Until
  // the list is in view, none.
  const [shown, setShown] = useState<Map<string, number> | null>(null);
  const [reduced, setReduced] = useState(false);

  const items = Children.toArray(children).filter(isValidElement);
  const keys = items.map((child, i) => String(child.key ?? i));
  const keyList = keys.join("|");

  // Wait for the list to scroll into view
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        setShown(new Map());
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Once in view, the items not yet shown spring in on the next frame, one
  // after another
  useEffect(() => {
    if (!shown) return;
    const fresh = keyList.split("|").filter((k) => k && !shown.has(k));
    if (!fresh.length) return;
    const frame = requestAnimationFrame(() =>
      setShown((prev) => {
        const next = new Map(prev ?? []);
        fresh.forEach((k, i) => next.set(k, i * stagger));
        return next;
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [shown, keyList, stagger]);

  return (
    <ul ref={ref} aria-label={label} className={className}>
      {items.map((child, i) => {
        const key = keys[i];
        const delay = shown?.get(key);
        const isIn = delay !== undefined;
        return (
          <li
            key={key}
            className={cn(itemClassName)}
            style={{
              opacity: isIn ? 1 : 0,
              transform: isIn || reduced ? "none" : "translate3d(0, 28px, 0) scale(0.98)",
              transition: isIn
                ? `transform 620ms ${SPRING} ${delay}s, opacity 300ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`
                : "none",
            }}
          >
            {child}
          </li>
        );
      })}
    </ul>
  );
}
