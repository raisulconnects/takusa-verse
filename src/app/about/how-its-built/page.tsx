import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How it's built",
  description:
    "The stack and the main pieces behind Takusa Verse: uploads, photo details, clean-up, safety and the Darkroom design.",
  alternates: { canonical: "/about/how-its-built" },
};

const STACK = [
  "Next.js 15",
  "React 19",
  "TypeScript",
  "Tailwind CSS v4",
  "MongoDB",
  "Mongoose",
  "NextAuth",
  "Cloudinary",
  "Motion",
  "Vercel",
];

// Each part: what it does for people, then how
const PARTS = [
  {
    title: "Uploads",
    body: "Photos and clips go straight from your browser to Cloudinary, so the site's own server never carries the files. Each upload is signed by the server first, and the server checks Cloudinary's signature on the result before anything is saved to a post.",
  },
  {
    title: "Photo details",
    body: "Camera, lens, aperture, shutter speed and ISO are read from each photo's own file data and tidied up, so nobody has to type f/2.8. A post keeps up to ten photos in the order you chose, and the first one is the cover.",
  },
  {
    title: "Clean-up",
    body: "Deleting a post also deletes its photos and video from Cloudinary, unless another post still uses the same file.",
  },
  {
    title: "Accounts and safety",
    body: "Sign-in uses NextAuth with sessions kept in signed tokens. Passwords are hashed with bcrypt. Logging in, signing up and uploading are rate-limited to slow down abuse.",
  },
  {
    title: "Design",
    body: "The Darkroom design system: warm umber and paper tones, one accent colour taken from a safelight, and one type family (Archivo) in several widths. Grease-pencil circles, film strips and contact sheets come from the way photographers actually work. A few components come from 21st.dev and are adapted to it.",
  },
  {
    title: "Pages",
    body: "Built with the Next.js App Router. Pages render on the server, and only the interactive parts, like the clip player or the contact sheet, run in the browser. The code is moving to TypeScript one redesigned file at a time.",
  },
];

export default function HowItsBuilt() {
  return (
    <main className="mx-auto max-w-4xl px-6 pt-20 pb-24 sm:pt-28">
      <Link
        href="/about"
        className="rounded-sm text-sm text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight dark:text-fog dark:hover:text-silver"
      >
        Back to About
      </Link>

      <h1 className="display mt-6 text-6xl text-slate-900 sm:text-7xl dark:text-silver">
        How it&apos;s built
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-700 dark:text-slate-300">
        Takusa Verse is a full stack web app, built and run by one developer. Here are
        the main pieces, and what each one does for the people using it.
      </p>

      {/* The stack, printed like the edge of a film strip */}
      <div className="mt-12 bg-[#100c0a] px-4 py-3">
        <ul aria-label="Technology used" className="film-edge flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-amber-400/85">
          {STACK.map((item) => (
            <li key={item}>
              <span aria-hidden>▸</span> {item}
            </li>
          ))}
        </ul>
      </div>

      <dl className="mt-14 divide-y divide-slate-200 dark:divide-white/[0.08]">
        {PARTS.map((part) => (
          <div key={part.title} className="grid gap-3 py-8 sm:grid-cols-[13rem_1fr] sm:gap-10">
            <dt className="display text-3xl text-slate-900 dark:text-silver">{part.title}</dt>
            <dd className="max-w-[38rem] leading-relaxed text-slate-700 dark:text-slate-300">
              {part.body}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-slate-200 pt-8 dark:border-white/[0.08]">
        <p className="max-w-md text-slate-600 dark:text-slate-300">
          The code is open. Have a look, or open an issue if something breaks.
        </p>
        <a
          href="https://github.com/raisulconnects/takusa-verse"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-md bg-safelight px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
        >
          View the code on GitHub
        </a>
      </div>
    </main>
  );
}
