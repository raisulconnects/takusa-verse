import type { Metadata } from "next";
import { FeedContextProvider } from "@/app/Providers/FeedProvider";
import { ShareBar } from "@/components/feed/share-bar";
import { FeedFilters, FEED_FILTERS, type FeedKind } from "@/components/feed/feed-filters";
import { FeedList } from "@/components/feed/feed-list";
import { cleanTagParam } from "@/../lib/feedFilter";

export const metadata: Metadata = { title: "Explore · Takusa Verse" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ kind?: string | string[]; tag?: string | string[] }>;

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default async function Explore({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const kind: FeedKind = FEED_FILTERS.find((f) => f.kind === one(params.kind))?.kind ?? "all";
  const tag: string | null = cleanTagParam(one(params.tag));

  return (
    <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 sm:px-6 sm:pt-10">
      <h1 className="sr-only">Explore</h1>
      <FeedContextProvider>
        <ShareBar />
        <FeedFilters kind={kind} tag={tag} />
        {/* A new key starts the feed over when the filters change */}
        <FeedList key={`${kind}:${tag ?? ""}`} kind={kind} tag={tag} />
      </FeedContextProvider>
    </main>
  );
}
