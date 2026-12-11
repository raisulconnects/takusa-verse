import Link from "next/link";
import { X } from "lucide-react";
import { LineSidebar } from "@/components/ui/line-sidebar";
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

function TagChip({ kind, tag, className }: { kind: FeedKind; tag: string; className?: string }) {
  return (
    <Link
      href={feedHref(kind, null)}
      aria-label={`Remove the tag filter #${tag}`}
      className={cn(
        "film-edge inline-flex items-center gap-1.5 rounded-sm bg-safelight px-2.5 py-1 text-sm text-white hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight",
        className,
      )}
    >
      #{tag}
      <X aria-hidden className="size-3.5" />
    </Link>
  );
}

// What the feed shows: one kind of post, and optionally one tag. A row on
// phones; from tablets up, a column of lines beside the feed.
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
    <div className={className}>
      {/* Phones: a row, the one shown underlined in safelight */}
      <nav aria-label="Filter the feed" className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-slate-200 md:hidden dark:border-white/[0.08]">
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
        {tag && <TagChip kind={kind} tag={tag} className="mb-1.5 ml-auto" />}
      </nav>

      {/* Tablets up: lines that light up near the pointer */}
      <div className="hidden md:block">
        <p className="film-edge mb-4 text-xs text-slate-500 dark:text-fog">▸ Showing</p>
        <LineSidebar
          label="Filter the feed"
          activeKey={kind}
          items={FEED_FILTERS.map((f) => ({ key: f.kind, label: f.label, href: feedHref(f.kind, tag) }))}
        />
        {tag && <TagChip kind={kind} tag={tag} className="mt-6" />}
      </div>
    </div>
  );
}
