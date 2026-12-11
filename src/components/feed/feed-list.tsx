"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import ErrorNotice from "@/app/Components/ErrorNotice";
import { useFeedProvider } from "@/app/Providers/FeedProvider";
import apiRequest from "@/../lib/apiRequest";
import { Develop } from "@/components/ui/develop";
import { FeedPost } from "./feed-post";
import type { FeedPostData } from "./post-kind";
import type { FeedKind } from "./feed-filters";

const PAGE_SIZE = 5; // posts per request

const KIND_WORD: Record<FeedKind, string> = {
  all: "posts",
  photos: "photos",
  stories: "stories",
  clips: "clips",
};

// The feed, newest first, loading more as you scroll. The page gives it a new
// key when the filters change, so it starts over.
export function FeedList({ kind, tag }: { kind: FeedKind; tag: string | null }) {
  const [posts, setPosts] = useState<FeedPostData[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const feed = useFeedProvider();
  const refresherCount = feed?.refresherCount ?? 0;

  const loaderRef = useRef<HTMLDivElement>(null);
  // Refs change at once, unlike state, so two calls can't both get through
  const busyRef = useRef(false);
  const requestRef = useRef(0); // id of the newest request
  const cursorRef = useRef<FeedPostData | null>(null); // last post received

  // reset: start again from the newest post, replacing any load in progress
  const loadPage = useCallback(
    async ({ reset = false } = {}) => {
      if (busyRef.current && !reset) return;

      const request = ++requestRef.current;
      busyRef.current = true;
      setLoading(true);
      setError("");
      if (reset) {
        cursorRef.current = null;
        setPosts([]);
        setHasMore(true);
      }

      const query = new URLSearchParams({ limit: String(PAGE_SIZE) });
      if (kind !== "all") query.set("kind", kind);
      if (tag) query.set("tag", tag);
      if (cursorRef.current) {
        query.set("before", cursorRef.current.createdAt);
        query.set("beforeId", cursorRef.current._id);
      }

      try {
        const data: { posts: FeedPostData[]; hasMore: boolean } = await apiRequest(
          `/api/posts/feed?${query}`,
          { cache: "no-store" },
          "The feed couldn't be loaded.",
        );
        if (request !== requestRef.current) return; // outdated

        cursorRef.current = data.posts.at(-1) || cursorRef.current;
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...data.posts.filter((p) => !seen.has(p._id))];
        });
        setHasMore(data.hasMore);
      } catch (err) {
        if (request !== requestRef.current) return;
        console.error("Failed to fetch posts:", (err as Error).message);
        setError((err as Error).message); // also stops the observer until a retry
      } finally {
        if (request === requestRef.current) {
          busyRef.current = false;
          setLoading(false);
        }
      }
    },
    [kind, tag],
  );

  // First page, and a fresh start whenever a refresh is triggered
  useEffect(() => {
    loadPage({ reset: true });
  }, [refresherCount, loadPage]);

  // Load the next page when the end comes into view. Only watches once a
  // page has arrived, so it can never race the first load.
  useEffect(() => {
    if (!loaderRef.current || !posts.length || !hasMore || loading || error) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadPage();
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [posts.length, hasMore, loading, error, loadPage]);

  const filtered = kind !== "all" || tag;

  return (
    <div>
      {/* Each post develops as it scrolls into view */}
      {posts.map((post) => (
        <Develop key={post._id}>
          <FeedPost post={post} />
        </Develop>
      ))}

      <div ref={loaderRef} aria-live="polite" className="pt-2 pb-8">
        {loading && (
          <div aria-label="Loading posts" role="status">
            {/* Blank frames waiting to be developed */}
            {[0, 1].map((i) => (
              <div key={i} className="border-b border-slate-200 py-10 motion-safe:animate-pulse sm:py-12 dark:border-white/[0.08]">
                <div className="mb-5 h-4 w-48 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
                <div className="aspect-[3/2] rounded-[3px] bg-slate-200 dark:bg-white/[0.06]" />
                <div className="mt-6 h-9 w-2/3 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
              </div>
            ))}
          </div>
        )}

        <ErrorNotice message={error}>
          <button
            type="button"
            onClick={() => loadPage({ reset: posts.length === 0 })}
            className="shrink-0 cursor-pointer font-bold underline"
          >
            Try again
          </button>
        </ErrorNotice>

        {!hasMore && !loading && !error && posts.length === 0 && (
          <div className="py-16 text-center">
            <p className="display text-4xl text-slate-900 dark:text-silver">
              {filtered
                ? `No ${KIND_WORD[kind]}${tag ? ` tagged #${tag}` : ""} yet.`
                : "Nothing here yet."}
            </p>
            <p className="mt-3 text-slate-600 dark:text-slate-300">
              Be the first to share one.
              {filtered && (
                <>
                  {" "}
                  Or{" "}
                  <Link href="/explore" className="underline underline-offset-4 hover:text-safelight">
                    see everything
                  </Link>
                  .
                </>
              )}
            </p>
          </div>
        )}

        {!hasMore && !error && posts.length > 0 && (
          <p className="film-edge pt-8 text-center text-sm text-slate-500 dark:text-fog">
            ▸ That&apos;s the end of the roll.
          </p>
        )}
      </div>
    </div>
  );
}
