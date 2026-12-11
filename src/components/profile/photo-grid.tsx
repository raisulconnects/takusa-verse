"use client";

// Adapted from Gallery Grid with Lightbox by moumensoliman, from 21st.dev:
// https://21st.dev/@moumensoliman/components/gallery-grid-block-shadcnui
//
// Kept: the square tiles in two or three columns, each fading and scaling in
// a little after the one before, and the dark overlay with the title that
// appears over a hovered photo. Changed: it shows a profile's photo posts and
// opens them in the site's own coverflow viewer, so its lightbox, category
// filters and heading are gone; motion/react instead of framer-motion, and
// plain buttons instead of shadcn's Card, Badge and Button; tiles have square
// corners like prints on a contact sheet, with a frame number under each;
// the overlay also shows on keyboard focus; an owner can pin a post, or make
// it the profile's cover, from its tile; and reduced motion skips the
// entrance and the zoom.

import { motion, useReducedMotion } from "motion/react";
import { Images, PanelTop, Pin } from "lucide-react";
import { cn } from "@/lib/utils";

export type GridPhoto = {
  id: string;
  src: string;
  alt: string;
  color?: string;
  title?: string;
  count: number; // photos in the post
  pinned?: boolean;
  cover?: boolean;
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

// Frame numbers run on from the previous page, like one long roll
const frameNumber = (n: number) => String(n).padStart(2, "0");

export function PhotoGrid({
  photos,
  onOpen,
  onTogglePin,
  onSetCover,
  pinsFull = false,
}: {
  photos: GridPhoto[];
  onOpen: (index: number) => void;
  // Only on your own profile
  onTogglePin?: (index: number) => void;
  onSetCover?: (index: number) => void;
  pinsFull?: boolean;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <ul aria-label="Photos" className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-3">
      {photos.map((photo, index) => (
        <motion.li
          key={photo.id}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          // Only the first rows stagger; later pages come in together
          transition={{ duration: 0.3, delay: reduceMotion ? 0 : Math.min(index % 12, 6) * 0.04 }}
        >
          <div className="group relative">
            <button
              type="button"
              onClick={() => onOpen(index)}
              aria-label={`Open ${photo.title || photo.alt}${photo.count > 1 ? `, ${photo.count} photos` : ""}`}
              className={cn("relative block aspect-square w-full cursor-pointer overflow-hidden rounded-[3px]", focusRing)}
              style={{ backgroundColor: photo.color }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- a sized Cloudinary copy is passed in */}
              <img
                src={photo.src}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
              />
              {/* The title over a dark veil, on hover and on focus */}
              <span
                aria-hidden
                className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 via-black/10 to-transparent p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100"
              >
                {photo.title && (
                  <span className="line-clamp-2 text-left text-sm font-semibold text-white">{photo.title}</span>
                )}
              </span>
              {photo.count > 1 && (
                <span
                  aria-hidden
                  className="film-edge absolute top-2 left-2 flex items-center gap-1 rounded-sm bg-black/60 px-1.5 py-0.5 text-xs text-white"
                >
                  <Images className="size-3.5" />
                  {photo.count}
                </span>
              )}
            </button>

            {onSetCover && (
              <button
                type="button"
                onClick={() => onSetCover(index)}
                aria-pressed={!!photo.cover}
                aria-label={photo.cover ? `${photo.title || photo.alt} is your cover. Remove it` : `Use ${photo.title || photo.alt} as your cover`}
                title={photo.cover ? "Your cover. Click to remove it" : "Use as your cover"}
                className={cn(
                  "absolute top-2 right-11 grid size-8 place-items-center rounded-sm transition-opacity",
                  photo.cover
                    ? "bg-silver text-umber"
                    : "bg-black/60 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100",
                  focusRing,
                )}
              >
                <PanelTop aria-hidden className="size-4" />
              </button>
            )}

            {onTogglePin && (
              <button
                type="button"
                onClick={() => onTogglePin(index)}
                disabled={!photo.pinned && pinsFull}
                aria-pressed={!!photo.pinned}
                aria-label={photo.pinned ? `Unpin ${photo.title || photo.alt} from your profile` : `Pin ${photo.title || photo.alt} to your profile`}
                title={
                  photo.pinned ? "Unpin from your profile" : pinsFull ? "You've pinned 6. Unpin one first." : "Pin to your profile"
                }
                className={cn(
                  "absolute top-2 right-2 grid size-8 place-items-center rounded-sm transition-opacity",
                  photo.pinned
                    ? "bg-safelight text-white"
                    : "bg-black/60 text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 disabled:cursor-not-allowed disabled:opacity-0 [@media(hover:none)]:opacity-100",
                  focusRing,
                )}
              >
                <Pin aria-hidden className={cn("size-4", photo.pinned && "fill-current")} />
              </button>
            )}
          </div>

          {/* Printed along the edge, like the number under a frame */}
          <p className="film-edge mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-fog">
            <span className="text-safelight/90">{frameNumber(index + 1)}</span>
            {photo.pinned && <span>pinned</span>}
            {photo.cover && <span>cover</span>}
          </p>
        </motion.li>
      ))}
    </ul>
  );
}
