import type { Metadata } from "next";
import { FeedContextProvider } from "@/app/Providers/FeedProvider";
import PostBox from "@/app/Components/PostBox";
import { FeedFilters, FEED_FILTERS, type FeedKind } from "@/components/feed/feed-filters";
import { FeedList } from "@/components/feed/feed-list";
import { FilmGrain } from "@/components/ui/film-grain";
import { cleanTagParam } from "@/../lib/feedFilter";

// Behind a login, so not for search results
export const metadata: Metadata = { title: "Explore", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ kind?: string | string[]; tag?: string | string[] }>;

const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v);

export default async function Explore({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const kind: FeedKind = FEED_FILTERS.find((f) => f.kind === one(params.kind))?.kind ?? "all";
  const tag: string | null = cleanTagParam(one(params.tag));

  return (
    // Phones: composer, filters, feed, one under the other. From tablets up
    // the filters stand in a column on the left, beside the composer and feed.
    <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 sm:px-6 sm:pt-10 md:grid md:max-w-[56rem] md:grid-cols-[9rem_minmax(0,1fr)] md:items-start md:gap-x-10 lg:max-w-[66rem] lg:grid-cols-[11rem_minmax(0,48rem)] lg:gap-x-16">
      <FilmGrain />
      <h1 className="sr-only">Explore</h1>
      <FeedContextProvider>
        <div className="md:col-start-2 md:row-start-1">
          <PostBox />
        </div>
        <FeedFilters
          kind={kind}
          tag={tag}
          className="my-6 md:sticky md:top-24 md:col-start-1 md:row-span-2 md:row-start-1 md:my-0"
        />
        <div className="md:col-start-2 md:row-start-2 md:mt-2">
          {/* A new key starts the feed over when the filters change */}
          <FeedList key={`${kind}:${tag ?? ""}`} kind={kind} tag={tag} />
        </div>
      </FeedContextProvider>
    </main>
  );
}
