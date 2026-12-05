"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Post from "./Post";
import ErrorNotice from "./ErrorNotice";
import { useFeedProvider } from "../Providers/FeedProvider";
import apiRequest from "../../../lib/apiRequest";
import { CheckCircle2 } from "lucide-react";

const PAGE_SIZE = 5; // How many posts to load per request

export default function FeedClient() {
  const [posts, setPosts] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { refresherCount } = useFeedProvider();

  const loaderRef = useRef(null);
  // Refs change immediately, unlike state, so two calls can't both get through
  const busyRef = useRef(false);
  const requestRef = useRef(0); // id of the newest request
  const cursorRef = useRef(null); // last post received

  // reset: start again from the newest post, replacing any load in progress
  const loadPage = useCallback(async ({ reset = false } = {}) => {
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

    const query = new URLSearchParams({ limit: PAGE_SIZE });
    if (cursorRef.current) {
      query.set("before", cursorRef.current.createdAt);
      query.set("beforeId", cursorRef.current._id);
    }

    try {
      const data = await apiRequest(
        `/api/posts/feed?${query}`,
        { cache: "no-store" },
        "The feed couldn't be loaded."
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
      console.error("Failed to fetch posts:", err.message);
      setError(err.message); // also stops the observer until a retry
    } finally {
      if (request === requestRef.current) {
        busyRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  // First page, and a fresh start whenever a refresh is triggered
  useEffect(() => {
    loadPage({ reset: true });
  }, [refresherCount, loadPage]);

  // Intersection Observer — load next batch. Only watches once a page has
  // arrived, so it can never race the first load.
  useEffect(() => {
    if (!loaderRef.current || !posts.length || !hasMore || loading || error) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadPage();
      },
      { threshold: 0.5 }
    );

    observer.observe(loaderRef.current);

    return () => observer.disconnect();
  }, [posts.length, hasMore, loading, error, loadPage]);

  return (
    <div className="pb-12">
      {posts.map((post) => (
        <Post key={post._id} post={post} />
      ))}

      {/* Loader sentinel & Skeleton */}
      <div ref={loaderRef} className="py-8 max-w-2xl mx-auto px-4">
        {loading && (
          <div className="space-y-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200/60 dark:border-slate-800 p-6 rounded-3xl animate-pulse space-y-4 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-200 dark:bg-slate-800" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-full w-1/3" />
                    <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-full w-1/4" />
                  </div>
                </div>
                <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-lg w-3/4" />
                <div className="h-40 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                <div className="flex gap-3 pt-2">
                  <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
                  <div className="h-9 bg-slate-200 dark:bg-slate-800 rounded-xl flex-1" />
                </div>
              </div>
            ))}
          </div>
        )}

        <ErrorNotice message={error}>
          <button
            type="button"
            onClick={() => loadPage({ reset: posts.length === 0 })}
            className="underline font-bold cursor-pointer shrink-0"
          >
            Try again
          </button>
        </ErrorNotice>

        {!hasMore && !loading && !error && posts.length === 0 && (
          <p className="py-6 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
            No posts yet. Be the first to share something!
          </p>
        )}

        {!hasMore && !error && posts.length > 0 && (
          <div className="flex flex-col items-center justify-center gap-2 py-6 text-center text-slate-500 dark:text-slate-400">
            <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 flex items-center justify-center text-rose-500 dark:text-rose-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              You're all caught up!
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">No more posts to display right now.</p>
          </div>
        )}
      </div>
    </div>
  );
}


