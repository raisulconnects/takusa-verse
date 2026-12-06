import Link from "next/link";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FeedKind = "all" | "photos" | "stories" | "clips";

export const FEED_FILTERS: { kind: FeedKind; label: string }[] = [
  { kind: "all", label: "All" },
  { kind: "photos", label: "Photos" },
  { kind: "stories", label: "Stories" },
  { kind: "clips", label: "Clips" },
];

export function feedHref(kind: FeedKind, tag: string | null) {
  const query = new URLSearchParams();
  if (kind !== "all") query.set("kind", kind);
  if (tag) query.set("tag", tag);
  const qs = query.toString();
  return qs ? `/explore?${qs}` : "/explore";
}

// What the feed shows: one kind of post, and optionally one tag. A row on
// phones; a column beside the feed from tablets up.
export function FeedFilters({
  kind,
  tag,
  className,
}: {
  kind: FeedKind;
  tag: string | null;
  className?: string;
}) {
  return (
    <nav
      aria-label="Filter the feed"
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-200 md:flex-col md:items-stretch md:gap-y-6 md:border-b-0 dark:border-white/[0.08]",
        className,
      )}
    >
      <ul className="flex gap-5 md:flex-col md:gap-1">
        {FEED_FILTERS.map((f) => {
          const active = f.kind === kind;
          return (
            <li key={f.kind}>
              <Link
                href={feedHref(f.kind, tag)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px block border-b-2 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
                  // Beside the feed: a bar on the left marks the one shown
                  "md:mb-0 md:border-b-0 md:border-l-2 md:py-1.5 md:pl-3 md:text-base",
                  active
                    ? "border-safelight text-slate-900 dark:text-silver"
                    : "border-transparent text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver",
                )}
              >
                {f.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {tag && (
        <Link
          href={feedHref(kind, null)}
          aria-label={`Remove the tag filter #${tag}`}
          className="film-edge mb-1.5 ml-auto inline-flex items-center gap-1.5 rounded-md bg-safelight px-2.5 md:mb-0 md:ml-3 md:self-start py-1 text-sm text-white hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
        >
          #{tag}
          <X aria-hidden className="size-3.5" />
        </Link>
      )}
    </nav>
  );
}
