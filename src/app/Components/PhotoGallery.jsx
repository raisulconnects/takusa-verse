"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import Modal from "./Modal";

const SHOWN = 4; // photos shown in the card; the rest are in the lightbox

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

function Lightbox({ images, startAt, onClose }) {
  const [index, setIndex] = useState(startAt);
  const image = images[index];
  const many = images.length > 1;
  const go = (step) => setIndex((i) => (i + step + images.length) % images.length);
  const camera = exifLine(image.exif);

  const navButton =
    "absolute top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer";

  return (
    <Modal
      onClose={onClose}
      closeOnBackdrop
      aria-label={many ? `Photo ${index + 1} of ${images.length}` : "Photo"}
      className="bg-black/85"
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
    >
      {/* select-none: quick clicks on the arrows count as a double-click,
          which would select the photo and paint it in the page's red
          selection colour */}
      <div className="relative w-full max-w-5xl flex flex-col items-center gap-3 select-none">
        <div className="w-full flex items-center justify-between text-white/80 text-xs font-semibold px-1">
          <span>{many ? `${index + 1} / ${images.length}` : ""}</span>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Close (Esc)"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative w-full flex justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element -- full size, any shape */}
          <img
            key={image.url}
            src={image.url}
            alt={describe(image, index, images.length)}
            width={image.width}
            height={image.height}
            className="max-w-full max-h-[75vh] w-auto h-auto object-contain rounded-lg"
            style={{ backgroundColor: image.color }}
          />
          {many && (
            <>
              <button type="button" onClick={() => go(-1)} className={`${navButton} left-2`} aria-label="Previous photo">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => go(1)} className={`${navButton} right-2`} aria-label="Next photo">
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {(image.alt || camera) && (
          <div className="text-center space-y-1 px-2">
            {image.alt && <p className="text-sm text-white/90">{image.alt}</p>}
            {camera && <p className="font-mono text-[11px] tracking-wide text-white/60">{camera}</p>}
          </div>
        )}
      </div>
    </Modal>
  );
}

// The photos of one post: a grid in the card, and a lightbox for all of them
// className places the gallery (the feed runs it edge to edge on phones)
export default function PhotoGallery({ images, className = "" }) {
  const [openAt, setOpenAt] = useState(null);
  if (!images.length) return null;

  const total = images.length;
  const shown = images.slice(0, SHOWN);
  const hidden = total - shown.length;

  // Shared look only. Each use sets its own position: `relative` for the
  // single photo, `absolute inset-0` for grid tiles. Putting both on one
  // element lets `relative` win and squashes the tile to zero height.
  const tileButton =
    "block w-full overflow-hidden sm:rounded-md bg-slate-200 dark:bg-tray cursor-zoom-in group/image focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-safelight";

  return (
    <>
      {total === 1 ? (
        <button
          type="button"
          onClick={() => setOpenAt(0)}
          className={`${tileButton} relative ${className}`}
          style={{ backgroundColor: images[0].color }}
          title="Click to enlarge"
          aria-label="Enlarge photo"
        >
          <Image
            src={images[0].url}
            alt={describe(images[0], 0, 1)}
            // Older photos have no saved size yet; any ratio works with h-auto
            width={images[0].width || 800}
            height={images[0].height || 450}
            sizes="(max-width: 672px) 100vw, 672px"
            // Keeps its own shape, never taller than most of the screen
            className="mx-auto w-full h-auto max-h-[70vh] object-contain"
          />
          <span className="absolute inset-0 flex items-end justify-end p-3 opacity-0 group-hover/image:opacity-100 transition-opacity duration-200">
            <span className="p-2 rounded-full bg-black/60 text-white">
              <Maximize2 className="w-4 h-4" />
            </span>
          </span>
        </button>
      ) : (
        <ul
          className={`grid gap-1 overflow-hidden sm:rounded-md ${LAYOUTS[shown.length].grid} ${className}`}
          aria-label={`${total} photos`}
        >
          {shown.map((image, i) => (
            <li key={image.publicId || image.url} className={`relative ${LAYOUTS[shown.length].tiles[i]}`}>
              <button
                type="button"
                onClick={() => setOpenAt(i)}
                className={`${tileButton} absolute inset-0 h-full`}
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
      )}

      {openAt !== null && (
        <Lightbox images={images} startAt={openAt} onClose={() => setOpenAt(null)} />
      )}
    </>
  );
}
