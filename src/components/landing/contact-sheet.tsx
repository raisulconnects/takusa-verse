"use client";

import { useState } from "react";
import { GreaseCircle } from "@/components/darkroom/grease-circle";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { cn } from "@/lib/utils";
import { CONTACT_SHEET, photoUrl } from "./photos";

const strips = [CONTACT_SHEET.slice(0, 6), CONTACT_SHEET.slice(6, 12)];

// A mention of a frame inside the story. Hovering or focusing it lights the
// frame up on the sheet; hovering the frame lights the mention up.
function FrameRef({
  frame,
  active,
  onActive,
  children,
}: {
  frame: string;
  active: string | null;
  onActive: (frame: string | null) => void;
  children: string;
}) {
  const on = active === frame;
  return (
    <button
      type="button"
      onMouseEnter={() => onActive(frame)}
      onMouseLeave={() => onActive(null)}
      onFocus={() => onActive(frame)}
      onBlur={() => onActive(null)}
      // A tap fires mouseenter first, so a click must only light up, never toggle
      onClick={() => onActive(frame)}
      aria-label={`Frame ${frame}: ${children}`}
      className={cn(
        "film-edge ml-1 rounded-sm px-1 py-px align-baseline text-[0.8em] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-safelight",
        on
          ? "bg-safelight text-white"
          : "bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-tray dark:text-amber-400",
      )}
    >
      {frame}
    </button>
  );
}

export function ContactSheet() {
  const [active, setActive] = useState<string | null>(null);
  const ref = (frame: string, label: string) => (
    <FrameRef frame={frame} active={active} onActive={setActive}>
      {label}
    </FrameRef>
  );

  return (
    <section aria-labelledby="sheet-title" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="max-w-2xl">
        <h2 id="sheet-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
          Every roll has a story.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          The frames show where you were. The story says what happened between them.
          Point at a frame in the story to find it on the sheet.
        </p>
      </div>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_19rem] lg:items-start">
        <div>
          {/* The sheet: black film strips printed on photo paper */}
          <figure className="bg-baryta p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] sm:p-5 dark:bg-[#d4cabb] dark:shadow-none">
            <div className="space-y-3 sm:space-y-4">
              {strips.map((strip, s) => (
                <div key={s} className="bg-[#100c0a] px-2 pt-1.5 pb-2 sm:px-3">
                  <p aria-hidden className="film-edge text-[10px] text-amber-400/80 sm:text-[11px]">
                    TAKUSA 400&ensp;&ensp;&ensp;{s === 0 ? "◂ 11A" : "◂ 14A"}&ensp;&ensp;&ensp;SAFETY FILM
                  </p>
                  <ul className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
                    {strip.map(({ photo, frame, pick }, i) => {
                      const lit = active === frame;
                      return (
                        <li
                          key={frame}
                          className="relative"
                          onMouseEnter={() => setActive(frame)}
                          // Only clear what this frame lit, not a highlight from the story
                          onMouseLeave={() => setActive((a) => (a === frame ? null : a))}
                        >
                          <div
                            className={cn(
                              "relative aspect-[3/2] overflow-hidden bg-slate-800 transition-[filter,outline-color] duration-300",
                              "outline-2 outline-offset-2 outline-transparent",
                              !pick && !lit && "grayscale",
                              lit && "outline-safelight",
                            )}
                          >
                            <DevelopImage
                              src={photoUrl(photo.id, 300, 200)}
                              alt={photo.alt}
                              width={300}
                              height={200}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          {pick && (
                            <GreaseCircle
                              className="-inset-x-[14%] -inset-y-[22%] h-[144%] w-[128%]"
                              delay={0.25 + s * 0.5 + i * 0.05}
                            />
                          )}
                          <p
                            aria-hidden
                            className={cn(
                              "film-edge mt-1 text-[10px] transition-colors sm:text-[11px]",
                              lit ? "text-white" : "text-amber-400/70",
                            )}
                          >
                            ▸ {frame}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
            <figcaption className="sr-only">
              A contact sheet of twelve frames from a city walk, with two frames circled
              as picks: the brick alley and the bridge at night.
            </figcaption>
          </figure>

          <p className="mt-4 text-sm text-slate-500 dark:text-fog">
            A post holds up to ten photos or one clip, in the order you choose. Camera
            settings are read from your files, and tags help people find it.
          </p>
        </div>

        {/* The story that goes with the sheet. Clearly an example, not a member's post */}
        <article aria-labelledby="sheet-story-title" className="border-l-2 border-safelight/70 pl-5">
          <h3 id="sheet-story-title" className="text-xl font-semibold text-slate-900 dark:text-silver">
            The long way to the river
          </h3>
          <div className="mt-4 space-y-4 text-[0.95rem] leading-relaxed text-slate-700 dark:text-slate-300">
            <p>
              We set out to find the river and were lost within ten minutes. The tower at
              the end of the street {ref("12", "the tower at the end of the street")} was
              the only thing we could steer by.
            </p>
            <p>
              The alley {ref("12A", "the brick alley")} is what finally let us out. It&apos;s
              still my favourite frame on the roll.
            </p>
            <p>
              By dusk the billboards were on {ref("14", "the billboards at dusk")}, our feet
              hurt, and then the bridge lit up {ref("15A", "the bridge at night")}. Nobody
              wanted to leave.
            </p>
            <p>
              We ended on a bench by the water {ref("17", "the bench by the water")}.
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
