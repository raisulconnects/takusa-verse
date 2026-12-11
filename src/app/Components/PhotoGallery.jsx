"use client";

import { useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { ArrowUpRight, X } from "lucide-react";
import { CoverflowCarousel } from "@/components/ui/coverflow-carousel";
import Modal from "./Modal";

const SHOWN = 4; // photos shown in the post; the rest are in the viewer

// Tall photos are shown at most 4:5 (width:height) in the feed
const TALLEST = 4 / 5;

// Grid layout and per-tile classes for 2, 3 and 4+ photos. Each keeps the
// whole grid under about 520px tall in the feed's 768px column.
const LAYOUTS = {
  2: { grid: "grid-cols-2", tiles: ["aspect-square", "aspect-square"] },
  3: { grid: "grid-cols-3", tiles: Array(3).fill("aspect-[3/4]") },
  4: { grid: "grid-cols-2", tiles: Array(4).fill("aspect-[3/2]") },
};

const describe = (image, index, total) =>
  image.alt || (total > 1 ? `Photo ${index + 1} of ${total}` : "Post photo");

// "Fujifilm X100V · 23mm · f/2 · 1/250 · ISO 400"
function exifLine(exif) {
  if (!exif) return "";
  return [exif.camera, exif.lens, exif.aperture, exif.shutter, exif.iso && `ISO ${exif.iso}`]
    .filter(Boolean)
    .join(" · ");
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

// The viewer shows a photo at most about 640px (1280px on sharp screens), so
// Cloudinary sends a copy no bigger than that instead of the original
const viewerSrc = (url) =>
  url.includes("res.cloudinary.com/") && url.includes("/image/upload/")
    ? url.replace("/image/upload/", "/image/upload/w_1400,c_limit,q_auto,f_auto/")
    : url;

const chromeButton = `grid size-10 place-items-center rounded-md text-silver/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer ${focusRing}`;

// Full screen, on film-base black: the post's photos in a coverflow, opened
// on the one that was clicked. Drag, swipe, the arrow keys or the dots move
// through them; a side photo comes to the centre when clicked; the empty
// space around them, the close button or Escape close it.
export function PhotoViewer({ images, startAt, caption, credit, onClose, postHref }) {
  const [index, setIndex] = useState(startAt);
  const reduceMotion = useReducedMotion();
  const image = images[index] ?? images[0];
  const many = images.length > 1;
  const camera = exifLine(image.exif);
  const words = image.alt || caption;

  const slides = images.map((img, i) => ({
    src: viewerSrc(img.url),
    alt: describe(img, i, images.length),
    color: img.color,
  }));

  return (
    <Modal
      onClose={onClose}
      aria-label={many ? `Photo ${index + 1} of ${images.length}` : "Photo"}
      className="p-0! bg-[#100c0a] backdrop-blur-none! text-silver"
    >
      <motion.div
        className="flex h-full w-full flex-col select-none"
        initial={{ opacity: reduceMotion ? 1 : 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-2 sm:px-5 sm:py-3">
          <span className="film-edge text-sm text-fog" aria-live="polite">
            {many ? `${index + 1} / ${images.length}` : ""}
          </span>
          <div className="flex items-center gap-1">
            {/* From a profile, the way on to the post and its comments */}
            {postHref && (
              <Link
                href={postHref}
                className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm text-silver/80 transition-colors hover:bg-white/10 hover:text-white ${focusRing}`}
              >
                Open post
                <ArrowUpRight aria-hidden className="size-4" />
              </Link>
            )}
            <button type="button" onClick={onClose} className={chromeButton} aria-label="Close" title="Close (Esc)">
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </div>

        {/* A click on the dark space around the strip closes it too. The card
            size leaves room for the bars; short screens (a phone held
            sideways) get less padding and a smaller allowance. */}
        <div
          className="flex min-h-0 flex-1 items-center [--viewer-card:max(120px,min(86vw,calc(100dvh_-_17rem),640px))] [@media(max-height:520px)]:[--viewer-card:max(120px,min(70vw,calc(100dvh_-_10.5rem)))]"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <CoverflowCarousel
            slides={slides}
            startIndex={startAt}
            onSelect={setIndex}
            onBackgroundClick={onClose}
            fit="contain"
            cardWidth="var(--viewer-card)"
            frameClassName="[@media(max-height:520px)]:py-3"
            rotate={40}
            fade={0.18}
            showNavigation
            showPagination
            autoFocus
            label="Photos"
          />
        </div>

        {/* Like the edge of a negative: what it is, who took it, the camera */}
        <div className="shrink-0 px-4 pt-2 pb-5 text-center sm:px-6 sm:pb-6">
          {words && (
            <p className="mx-auto line-clamp-2 max-w-2xl text-sm leading-relaxed text-silver/90">{words}</p>
          )}
          {(credit || camera) && (
            <p className="film-edge mt-1 text-xs text-fog">
              {credit}
              {credit && camera && <span aria-hidden>&ensp;·&ensp;</span>}
              {camera && <span className="text-amber-400/80">{camera}</span>}
            </p>
          )}
        </div>
      </motion.div>
    </Modal>
  );
}

// The photos of one post: one photo at its own shape, a grid for several, and a
// full-screen viewer for all of them. className places the gallery; caption
// and credit ("Name · 2 hours ago") go under the photo in the viewer.
export default function PhotoGallery({ images, className = "", caption = "", credit = "" }) {
  const [openAt, setOpenAt] = useState(null);
  if (!images.length) return null;

  const total = images.length;
  const shown = images.slice(0, SHOWN);
  const hidden = total - shown.length;

  let gallery;
  if (total === 1) {
    const image = images[0];
    // Old posts didn't save the size; those take it from the photo once loaded
    const known = !!(image.width && image.height);
    const w = image.width || 800;
    const h = image.height || 600;
    const ratio = w / h;
    // Its real width at most; tall photos narrower so they stop at 4:5; and
    // never taller than three quarters of the screen
    const width = known
      ? `min(100%, ${w}px, ${(ratio / TALLEST) * 100}%, calc(${ratio} * 75vh))`
      : "fit-content";
    gallery = (
      <div className={className}>
        <figure className="mx-auto max-w-full" style={{ width }}>
          <button
            type="button"
            onClick={() => setOpenAt(0)}
            className={`block w-full cursor-pointer overflow-hidden rounded-[3px] ${focusRing}`}
            style={{ backgroundColor: image.color }}
            aria-label="Open photo"
          >
            <Image
              src={image.url}
              alt={describe(image, 0, 1)}
              width={w}
              height={h}
              quality={85}
              sizes="(max-width: 768px) 100vw, 768px"
              className={known ? "block h-auto w-full" : "block h-auto max-h-[75vh] w-auto max-w-full"}
            />
          </button>
        </figure>
      </div>
    );
  } else {
    gallery = (
      <ul
        className={`grid gap-1 overflow-hidden rounded-[3px] ${LAYOUTS[shown.length].grid} ${className}`}
        aria-label={`${total} photos`}
      >
        {shown.map((image, i) => (
          <li key={image.publicId || image.url} className={`relative ${LAYOUTS[shown.length].tiles[i]}`}>
            <button
              type="button"
              onClick={() => setOpenAt(i)}
              className={`absolute inset-0 block h-full w-full cursor-pointer overflow-hidden bg-slate-200 dark:bg-tray focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-safelight`}
              style={{ backgroundColor: image.color }}
              aria-label={
                i === shown.length - 1 && hidden > 0
                  ? `Open photo ${i + 1}, and ${hidden} more`
                  : `Open photo ${i + 1} of ${total}`
              }
            >
              <Image
                src={image.url}
                alt={describe(image, i, total)}
                fill
                sizes="(max-width: 768px) 50vw, 384px"
                className="object-cover"
              />
              {i === shown.length - 1 && hidden > 0 && (
                <span className="display absolute inset-0 flex items-center justify-center bg-black/60 text-4xl text-white">
                  +{hidden}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <>
      {gallery}
      {openAt !== null && (
        <PhotoViewer
          images={images}
          startAt={openAt}
          caption={caption}
          credit={credit}
          onClose={() => setOpenAt(null)}
        />
      )}
    </>
  );
}
