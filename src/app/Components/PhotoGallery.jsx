"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import Modal from "./Modal";

const SHOWN = 4; // photos shown in the card; the rest are in the viewer

// Tall photos are shown at most 4:5 (width:height) in the feed
const TALLEST = 4 / 5;

// Grid layout and per-tile classes for 2, 3 and 4+ photos. Each keeps the
// whole grid under about 450px tall in a 672px column.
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

const chromeButton = `grid size-10 place-items-center rounded-md text-silver/80 transition-colors hover:bg-white/10 hover:text-white cursor-pointer ${focusRing}`;

// Largest size that fits the box without going past the photo's own size
function fit(width, height, boxW, boxH) {
  const scale = Math.min(boxW / width, boxH / height, 1);
  return { w: Math.round(width * scale), h: Math.round(height * scale) };
}

const clamp = (v, limit) => Math.max(-limit, Math.min(limit, v));

// Full screen, on film-base black. The photo grows out of its place in the
// feed, fits the screen up to its own size, and can be zoomed to 100%.
// sourceOf(i) gives where photo i sits on the page, if it's shown there.
function PhotoViewer({ images, startAt, sourceOf, caption, credit, onClose }) {
  const [index, setIndex] = useState(startAt);
  const [stage, setStage] = useState(null); // { w, h, left, top }
  const [natural, setNatural] = useState({}); // sizes learned on load, for older photos
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [drag, setDrag] = useState(null); // { dx, dy } while a finger or mouse moves
  const [closing, setClosing] = useState(null); // where to shrink back to
  // Where the opening animation starts: null for none, undefined until known
  const [from, setFrom] = useState(undefined);
  const reduceMotion = useReducedMotion();

  const stageRef = useRef(null);
  const pointer = useRef(null);
  const thumbs = useRef([]);

  const image = images[index];
  const many = images.length > 1;
  const camera = exifLine(image.exif);
  const words = image.alt || caption;

  const own = natural[index] || {
    w: image.width || 1600,
    h: image.height || 1200,
  };
  const pad = stage && stage.w < 640 ? 12 : 40;
  const shown = stage ? fit(own.w, own.h, stage.w - pad * 2, stage.h - pad * 2) : null;
  const zoomScale = shown ? own.w / shown.w : 1;
  const zoomable = zoomScale > 1.15;

  // Measure the space for the photo, and keep measuring as the window changes
  useEffect(() => {
    const el = stageRef.current;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setStage({ w: r.width, h: r.height, left: r.left, top: r.top });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Where a box the size of the shown photo has to move and scale to cover rect
  const offsetTo = useCallback(
    (rect, size) => {
      if (!rect || !stage || !size) return null;
      const cx = stage.left + stage.w / 2;
      const cy = stage.top + stage.h / 2;
      return {
        x: rect.left + rect.width / 2 - cx,
        y: rect.top + rect.height / 2 - cy,
        scale: Math.max(rect.width / size.w, rect.height / size.h),
      };
    },
    [stage]
  );

  // Worked out once, as soon as the space for the photo is measured
  useEffect(() => {
    if (from !== undefined || !shown) return;
    setFrom(reduceMotion ? null : offsetTo(sourceOf(startAt), shown));
  }, [from, shown, reduceMotion, offsetTo, sourceOf, startAt]);

  const go = (step) => {
    setIndex((i) => (i + step + images.length) % images.length);
    setZoomed(false);
    setPan({ x: 0, y: 0 });
  };

  const requestClose = () => {
    if (closing) return;
    if (reduceMotion || !shown) return onClose();
    // Shrink back into the feed if this photo is on screen there; else fade
    const rect = sourceOf(index);
    const onScreen = rect && rect.bottom > 0 && rect.top < window.innerHeight;
    setZoomed(false);
    setPan({ x: 0, y: 0 });
    setClosing(onScreen ? offsetTo(rect, shown) : { x: 0, y: 40, scale: 0.96, fade: true });
  };

  useEffect(() => {
    thumbs.current[index]?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [index]);

  // Zoom in on the point that was clicked, keeping it under the pointer
  const toggleZoom = (clientX, clientY) => {
    if (!zoomable) return;
    if (zoomed) {
      setZoomed(false);
      setPan({ x: 0, y: 0 });
      return;
    }
    let x = 0;
    let y = 0;
    if (clientX !== undefined && stage) {
      x = (stage.left + stage.w / 2 - clientX) * (zoomScale - 1);
      y = (stage.top + stage.h / 2 - clientY) * (zoomScale - 1);
    }
    setZoomed(true);
    setPan(clampPan(x, y));
  };

  // How far a zoomed photo can move before its edge leaves the screen's edge
  const clampPan = (x, y) => {
    if (!shown || !stage) return { x: 0, y: 0 };
    const limitX = Math.max(0, (shown.w * zoomScale - stage.w) / 2);
    const limitY = Math.max(0, (shown.h * zoomScale - stage.h) / 2);
    return { x: clamp(x, limitX), y: clamp(y, limitY) };
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    pointer.current = { x: e.clientX, y: e.clientY, pan, onPhoto: e.target !== e.currentTarget };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e) => {
    const p = pointer.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (zoomed) setPan(clampPan(p.pan.x + dx, p.pan.y + dy));
    setDrag({ dx, dy });
  };

  const onPointerUp = (e) => {
    const p = pointer.current;
    pointer.current = null;
    setDrag(null);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const moved = Math.hypot(dx, dy) > 6;

    if (!moved) {
      // A tap: on the photo it zooms, on the dark around it it closes
      if (p.onPhoto) toggleZoom(e.clientX, e.clientY);
      else requestClose();
      return;
    }
    if (zoomed) return;
    if (many && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy > 100 && dy > Math.abs(dx)) requestClose();
  };

  // While swiping, the photo follows the finger; pulling down fades the dark
  const pull = drag && !zoomed ? drag : { dx: 0, dy: 0 };
  const swipingDown = pull.dy > 0 && pull.dy > Math.abs(pull.dx);
  const backdrop = closing ? 0 : swipingDown ? Math.max(0.4, 1 - pull.dy / 400) : 1;
  const quick = reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 36 };

  return (
    <Modal
      onClose={requestClose}
      aria-label={many ? `Photo ${index + 1} of ${images.length}` : "Photo"}
      className="p-0! bg-transparent backdrop-blur-none! text-silver"
      onKeyDown={(e) => {
        if (many && e.key === "ArrowRight") go(1);
        if (many && e.key === "ArrowLeft") go(-1);
      }}
    >
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-[#100c0a]"
        initial={{ opacity: reduceMotion ? 1 : 0 }}
        animate={{ opacity: backdrop }}
        transition={reduceMotion ? { duration: 0 } : { duration: drag ? 0 : 0.25 }}
      />

      {/* select-none: quick taps on the arrows would otherwise select the photo */}
      <motion.div
        className="relative flex h-full w-full flex-col select-none"
        initial={{ opacity: reduceMotion ? 1 : 0 }}
        animate={{ opacity: closing || swipingDown ? 0 : 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2 }}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-2 sm:px-5 sm:py-3">
          <span className="film-edge text-sm text-fog">
            {many ? `${index + 1} / ${images.length}` : ""}
          </span>
          <div className="flex items-center gap-1">
            {zoomable && (
              <button
                type="button"
                onClick={() => toggleZoom()}
                className={chromeButton}
                aria-label={zoomed ? "Fit to screen" : "Zoom to full size"}
                aria-pressed={zoomed}
                title={zoomed ? "Fit to screen" : "Full size"}
              >
                {zoomed ? <ZoomOut aria-hidden className="size-5" /> : <ZoomIn aria-hidden className="size-5" />}
              </button>
            )}
            <button
              type="button"
              onClick={requestClose}
              className={chromeButton}
              aria-label="Close"
              title="Close (Esc)"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* The photo sits above the bars' layer so it can grow from the feed */}
      <div className="pointer-events-none absolute inset-0 flex flex-col">
        <div className="h-14 shrink-0 sm:h-16" />
        <div
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            pointer.current = null;
            setDrag(null);
          }}
          className="pointer-events-auto relative min-h-0 flex-1 touch-none overflow-hidden"
        >
          {shown && from !== undefined && (
            <motion.div
              className="absolute top-1/2 left-1/2"
              style={{ width: shown.w, height: shown.h, marginLeft: -shown.w / 2, marginTop: -shown.h / 2 }}
              initial={from ? { x: from.x, y: from.y, scale: from.scale } : false}
              animate={
                closing
                  ? { x: closing.x, y: closing.y, scale: closing.scale, opacity: closing.fade ? 0 : 1 }
                  : { x: pull.dx, y: swipingDown ? pull.dy : 0, scale: swipingDown ? Math.max(0.85, 1 - pull.dy / 1500) : 1, opacity: 1 }
              }
              transition={drag ? { duration: 0 } : quick}
              onAnimationComplete={() => {
                if (closing) onClose();
              }}
            >
              <motion.img
                key={image.url}
                src={image.url}
                alt={describe(image, index, images.length)}
                draggable={false}
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  if (!image.width && w) setNatural((n) => ({ ...n, [index]: { w, h } }));
                }}
                className={`block h-full w-full rounded-sm object-contain ${
                  zoomable ? (zoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in") : ""
                }`}
                style={{ backgroundColor: image.color }}
                animate={{ scale: zoomed ? zoomScale : 1, x: pan.x, y: pan.y }}
                transition={drag && zoomed ? { duration: 0 } : quick}
              />
            </motion.div>
          )}

          {many && (
            <>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={() => go(-1)}
                className={`absolute top-1/2 left-3 hidden -translate-y-1/2 sm:grid ${chromeButton} bg-black/40`}
                aria-label="Previous photo"
              >
                <ChevronLeft aria-hidden className="size-6" />
              </button>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                onClick={() => go(1)}
                className={`absolute top-1/2 right-3 hidden -translate-y-1/2 sm:grid ${chromeButton} bg-black/40`}
                aria-label="Next photo"
              >
                <ChevronRight aria-hidden className="size-6" />
              </button>
            </>
          )}
        </div>

        {/* Like the edge of a negative: what it is, who took it, the camera */}
        <motion.div
          className="pointer-events-auto shrink-0 px-4 pt-3 pb-4 text-center sm:px-6 sm:pb-5"
          initial={{ opacity: reduceMotion ? 1 : 0 }}
          animate={{ opacity: closing || swipingDown ? 0 : 1 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
        >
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

          {many && (
            <ul aria-label="All photos" className="mx-auto mt-3 flex w-fit max-w-full gap-1.5 overflow-x-auto p-1">
              {images.map((img, i) => (
                <li key={img.publicId || img.url} className="shrink-0">
                  <button
                    ref={(el) => {
                      thumbs.current[i] = el;
                    }}
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setZoomed(false);
                      setPan({ x: 0, y: 0 });
                    }}
                    aria-label={`Photo ${i + 1} of ${images.length}`}
                    aria-current={i === index ? "true" : undefined}
                    className={`relative block size-12 overflow-hidden rounded-sm transition-opacity sm:size-14 ${focusRing} ${
                      i === index ? "opacity-100 ring-2 ring-safelight" : "opacity-50 hover:opacity-90"
                    }`}
                    style={{ backgroundColor: img.color }}
                  >
                    <Image src={img.url} alt="" fill sizes="56px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      </div>
    </Modal>
  );
}

// The photos of one post: a print for one photo, a grid for several, and a
// full-screen viewer for all of them. className places the gallery; caption
// and credit ("Name · 2 hours ago") go under the photo in the viewer.
export default function PhotoGallery({ images, className = "", caption = "", credit = "" }) {
  const [openAt, setOpenAt] = useState(null);
  const tiles = useRef([]);
  if (!images.length) return null;

  const total = images.length;
  const shown = images.slice(0, SHOWN);
  const hidden = total - shown.length;
  const sourceOf = (i) => tiles.current[i]?.getBoundingClientRect();

  let gallery;
  if (total === 1) {
    const image = images[0];
    const w = image.width || 800;
    const h = image.height || 600;
    const ratio = w / h;
    // Its real width at most; tall photos narrower so they stop at 4:5; and
    // never taller than three quarters of the screen. 1.5rem is the border.
    const width = `min(100%, calc(${w}px + 1.5rem), calc(${(ratio / TALLEST) * 100}% + 1.5rem), calc(${ratio} * 75vh + 1.5rem))`;
    gallery = (
      <div className={`px-5 sm:px-0 ${className}`}>
        {/* A print: the photo on a thin paper border */}
        <figure
          className="mx-auto rounded-md bg-[#fbf9f5] p-2 shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_28px_-16px_rgb(0_0_0/0.35)] ring-1 ring-black/5 sm:p-3 dark:bg-[#d4cabb] dark:ring-0"
          style={{ width }}
        >
          <button
            ref={(el) => {
              tiles.current[0] = el;
            }}
            type="button"
            onClick={() => setOpenAt(0)}
            className={`block w-full cursor-zoom-in overflow-hidden rounded-sm ${focusRing}`}
            style={{ backgroundColor: image.color }}
            aria-label="Open photo"
          >
            <Image
              src={image.url}
              alt={describe(image, 0, 1)}
              width={w}
              height={h}
              quality={85}
              sizes="(max-width: 672px) 100vw, 672px"
              className="block h-auto w-full"
            />
          </button>
        </figure>
      </div>
    );
  } else {
    gallery = (
      <ul
        className={`grid gap-1 overflow-hidden sm:rounded-md ${LAYOUTS[shown.length].grid} ${className}`}
        aria-label={`${total} photos`}
      >
        {shown.map((image, i) => (
          <li key={image.publicId || image.url} className={`relative ${LAYOUTS[shown.length].tiles[i]}`}>
            <button
              ref={(el) => {
                tiles.current[i] = el;
              }}
              type="button"
              onClick={() => setOpenAt(i)}
              className={`absolute inset-0 block h-full w-full cursor-zoom-in overflow-hidden bg-slate-200 dark:bg-tray focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-safelight`}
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
                sizes="(max-width: 672px) 50vw, 336px"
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
          sourceOf={sourceOf}
          caption={caption}
          credit={credit}
          onClose={() => setOpenAt(null)}
        />
      )}
    </>
  );
}
