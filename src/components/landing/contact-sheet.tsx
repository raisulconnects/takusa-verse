import { GreaseCircle } from "@/components/darkroom/grease-circle";
import { DevelopImage } from "@/components/darkroom/develop-image";
import { CONTACT_SHEET, photoUrl } from "./photos";

const strips = [CONTACT_SHEET.slice(0, 6), CONTACT_SHEET.slice(6, 12)];

// What a post can actually do today, nothing promised that isn't built
const NOTES = [
  { title: "Up to ten frames", body: "Put a whole walk, trip or shoot in one post, in the order you choose." },
  { title: "The first one is the cover", body: "It's the frame people see first. The rest are a tap away." },
  { title: "Settings from the file", body: "Camera, lens, aperture, shutter and ISO are read from your photo, so nobody types f/2.8." },
  { title: "Tags", body: "Mark a series #street, #film or #night, up to ten tags a post." },
];

export function ContactSheet() {
  return (
    <section aria-labelledby="sheet-title" className="mx-auto max-w-6xl px-6 py-24 sm:py-32">
      <div className="max-w-2xl">
        <h2 id="sheet-title" className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
          Every post is a contact sheet.
        </h2>
        <p className="mt-5 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
          Pick the frames that belong together, put them in order, and mark the one
          that matters most. The picks below come out in colour.
        </p>
      </div>

      <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_17rem] lg:items-start">
        {/* The sheet: black film strips printed on photo paper */}
        <figure className="bg-baryta p-3 shadow-[0_0_0_1px_rgb(0_0_0/0.06)] sm:p-5">
          <div className="space-y-3 sm:space-y-4">
            {strips.map((strip, s) => (
              <div key={s} className="bg-[#100c0a] px-2 pt-1.5 pb-2 sm:px-3">
                <p aria-hidden className="film-edge text-[10px] text-amber-400/80 sm:text-[11px]">
                  TAKUSA 400&ensp;&ensp;&ensp;{s === 0 ? "◂ 11A" : "◂ 14A"}&ensp;&ensp;&ensp;SAFETY FILM
                </p>
                <ul className="mt-1 grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
                  {strip.map(({ photo, frame, pick }, i) => (
                    <li key={frame} className="relative">
                      <div
                        className={
                          pick
                            ? "relative aspect-[3/2] overflow-hidden bg-slate-800"
                            : "relative aspect-[3/2] overflow-hidden bg-slate-800 grayscale transition-[filter] duration-500 hover:grayscale-0"
                        }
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
                      <p aria-hidden className="film-edge mt-1 text-[10px] text-amber-400/70 sm:text-[11px]">
                        ▸ {frame}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <figcaption className="sr-only">
            A contact sheet of twelve frames from a city walk, with two frames circled
            as picks: the brick alley and the bridge at night.
          </figcaption>
        </figure>

        {/* Short notes beside the sheet, like the tiles on a moodboard */}
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
          {NOTES.map((note) => (
            <li key={note.title} className="border-l-2 border-safelight/70 pl-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-silver">{note.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{note.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
