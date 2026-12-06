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

// What the feed shows: one kind of post, and optionally one tag
export function FeedFilters({ kind, tag }: { kind: FeedKind; tag: string | null }) {
  return (
    <nav aria-label="Filter the feed" className="mt-6 mb-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-200 dark:border-white/[0.08]">
      <ul className="flex gap-5">
        {FEED_FILTERS.map((f) => {
          const active = f.kind === kind;
          return (
            <li key={f.kind}>
              <Link
                href={feedHref(f.kind, tag)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px block border-b-2 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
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
          className="film-edge mb-1.5 ml-auto inline-flex items-center gap-1.5 rounded-sm bg-safelight px-2.5 py-1 text-sm text-white hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
        >
          #{tag}
          <X aria-hidden className="size-3.5" />
        </Link>
      )}
    </nav>
  );
}
