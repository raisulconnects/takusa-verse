import Link from "next/link";
import { LogoHorizontal } from "@/components/site/logo";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 dark:border-white/[0.06]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <LogoHorizontal label="Takusa Verse" className="w-[150px]" />
          <p className="mt-3 text-sm text-slate-600 dark:text-fog">
            A place for the photos, clips and stories behind a moment. Made by Raisul Tanna.
          </p>
        </div>

        <ul className="flex items-center gap-5 text-sm">
          <li>
            <Link href="/about" className="text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver">
              About
            </Link>
          </li>
          <li>
            <a
              href="https://github.com/raisulconnects"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver"
            >
              GitHub
            </a>
          </li>
          <li>
            <a
              href="https://linkedin.com/in/raisul-tanna"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver"
            >
              LinkedIn
            </a>
          </li>
          <li className="film-edge text-xs text-slate-500 dark:text-fog/70">© {new Date().getFullYear()}</li>
        </ul>
      </div>
    </footer>
  );
}
