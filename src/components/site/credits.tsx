import { ALL_CREDITS } from "@/components/landing/photos";
import { CLIP_CREDITS } from "@/components/landing/clips";

const list = (names: string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];

// Credits for the stand-in photos and clips on the home page
export function Credits({ className }: { className?: string }) {
  return (
    <details className={`group text-xs leading-relaxed text-slate-500 dark:text-fog ${className ?? ""}`}>
      <summary className="cursor-pointer list-none rounded-sm focus-visible:outline-2 focus-visible:outline-safelight [&::-webkit-details-marker]:hidden">
        Photos on the home page are from Unsplash and videos from Pexels.{" "}
        <span className="underline underline-offset-2 group-open:hidden">See credits</span>
        <span className="hidden underline underline-offset-2 group-open:inline">Hide credits</span>
      </summary>
      <p className="mt-3">
        Photos by {list(ALL_CREDITS)}. Videos by {list(CLIP_CREDITS)}.
      </p>
    </details>
  );
}
