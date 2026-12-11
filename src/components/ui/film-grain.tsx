"use client";

// A fine film grain over the page background.
//
// Adapted from Noise by David Haz, from React Bits
// (https://reactbits.dev/animations/noise, MIT + Commons Clause). Kept: the
// grain tile, drawn once on a canvas from a seeded random generator, so it is
// the same on every visit, and repeated across the page. Changed: the grain
// stays still (the original redraws it up to 24 times a second, which costs
// battery for a whole-page layer); the dust, scratches, scanlines and
// flicker are gone; and it sits under the page's content, so photos stay
// clean and only the paper or darkroom wall behind them is grainy.

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const TILE = 256;

// A small seeded random generator (mulberry32), as in the original
function generator(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintTile(contrast: number) {
  const canvas = document.createElement("canvas");
  canvas.width = TILE;
  canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(TILE, TILE);
  const data = image.data;
  const random = generator(1013904223);
  const range = 0.5 + contrast * 1.1;
  for (let i = 0; i < data.length; i += 4) {
    // Two samples added: grain clusters around the middle grey, like film
    const value = Math.min(1, Math.max(0, 0.5 + (random() + random() - 1) * range)) * 255;
    data[i] = data[i + 1] = data[i + 2] = value;
    data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function FilmGrain({ contrast = 0.6, className }: { contrast?: number; className?: string }) {
  const grainRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grain = grainRef.current;
    if (!grain) return;
    let url = "";
    let alive = true;
    paintTile(contrast)?.toBlob((blob) => {
      if (!alive || !blob) return;
      url = URL.createObjectURL(blob);
      grain.style.backgroundImage = `url("${url}")`;
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [contrast]);

  return (
    <div
      ref={grainRef}
      aria-hidden
      className={cn(
        // Fixed behind everything; the page's content sits above it
        "pointer-events-none fixed inset-0 -z-10 bg-repeat opacity-[0.05] mix-blend-multiply dark:opacity-[0.045] dark:mix-blend-screen",
        className,
      )}
      style={{ backgroundSize: `${TILE}px ${TILE}px` }}
    />
  );
}
