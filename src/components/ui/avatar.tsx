import Image from "next/image";
import { cn } from "@/lib/utils";
import { avatarSrc } from "@/../lib/avatar";

// Muted, warm darkroom tones, all dark enough for white initials on top
const TONES = ["#a8402f", "#8a5a2b", "#5f6b3a", "#3f6170", "#6e4a6b", "#7a4f3c"];

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

// The same person always gets the same tone
function toneOf(key: string) {
  let hash = 0;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return TONES[Math.abs(hash) % TONES.length];
}

// A person's picture, or their initials until they have one. Decorative:
// the name is always written next to it, so it has no text of its own.
// src is the picture as stored; Cloudinary pictures come cropped to a square
// around the face, px pixels wide (about twice the largest size shown).
export function Avatar({
  name,
  src: stored,
  colorKey,
  className,
  px = 96,
}: {
  name: string;
  src?: string | null;
  colorKey?: string; // e.g. the user's id, so two people called Sam differ
  className?: string;
  px?: number;
}) {
  const src = avatarSrc(stored, px);
  return (
    <span
      aria-hidden
      className={cn(
        "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md text-sm font-semibold text-white select-none",
        className,
      )}
      style={src ? undefined : { backgroundColor: toneOf(colorKey || name) }}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={Math.round(px / 2) + "px"} className="object-cover" />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}
