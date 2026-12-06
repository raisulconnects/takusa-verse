"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { Film, Image as ImageIcon, PenLine, X } from "lucide-react";
import PostBox from "@/app/Components/PostBox";
import { cn } from "@/lib/utils";

export type ShareStart = "write" | "photos" | "clip" | "story";

const SHORTCUTS: { start: ShareStart; label: string; icon: typeof ImageIcon }[] = [
  { start: "photos", label: "Photos", icon: ImageIcon },
  { start: "clip", label: "Clip", icon: Film },
  { start: "story", label: "Story", icon: PenLine },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

// A slim bar at the top of the feed. It opens the composer in a panel, which
// stays mounted while closed, so a half-written post is still there next time.
export function ShareBar() {
  const { data } = useSession();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  // What to do as the composer opens, and a counter so it happens every time
  const [start, setStart] = useState<{ what: ShareStart; n: number }>({ what: "write", n: 0 });

  const open = (what: ShareStart, opener: HTMLElement) => {
    openerRef.current = opener;
    dialogRef.current?.showModal();
    setIsOpen(true);
    setStart((s) => ({ what, n: s.n + 1 }));
    // Opened here, inside the click: Safari ignores a file picker opened later
    const picker = what === "photos" ? "imageUpload" : what === "clip" ? "videoUpload" : null;
    if (picker) document.getElementById(picker)?.click();
  };
  const close = () => dialogRef.current?.close();

  // The page behind doesn't scroll while the panel is open
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  const first = data?.user?.name?.split(" ")[0];

  return (
    <>
      <div className="flex items-stretch gap-1 border border-slate-300 bg-white sm:gap-2 dark:border-white/12 dark:bg-tray">
        <button
          type="button"
          onClick={(e) => open("write", e.currentTarget)}
          className={cn(
            "min-w-0 flex-1 px-4 py-3.5 text-left text-slate-500 hover:text-slate-900 dark:text-fog dark:hover:text-silver",
            focusRing,
          )}
        >
          <span className="block truncate">
            {first ? `Share a moment, ${first}` : "Share a moment"}
          </span>
        </button>
        {SHORTCUTS.map(({ start: what, label, icon: Icon }) => (
          <button
            key={what}
            type="button"
            onClick={(e) => open(what, e.currentTarget)}
            aria-label={`Share ${label.toLowerCase() === "photos" ? "photos" : `a ${label.toLowerCase()}`}`}
            className={cn(
              "flex items-center gap-1.5 px-3 text-sm font-medium text-slate-600 hover:text-safelight sm:px-3.5 dark:text-fog dark:hover:text-silver",
              focusRing,
            )}
          >
            <Icon aria-hidden className="size-5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="share-title"
        onClose={() => {
          setIsOpen(false);
          openerRef.current?.focus();
        }}
        onClick={(e) => {
          // A click on the dimmed backdrop closes it; the draft is kept
          if (e.target === e.currentTarget) close();
        }}
        className="m-auto max-h-[min(90vh,52rem)] w-[min(42rem,calc(100%-1.5rem))] overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-black/70"
      >
        <div className="bg-[#f7f4ef] text-slate-900 dark:bg-umber dark:text-silver">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/[0.08]">
            <h2 id="share-title" className="display text-3xl">
              Share a moment
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close. Your draft is kept"
              className={cn("grid size-9 place-items-center rounded-sm text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver", focusRing)}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <PostBox start={start.what} startKey={start.n} onPosted={close} className="p-5" />
        </div>
      </dialog>
    </>
  );
}
