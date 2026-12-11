"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import apiRequest from "@/../lib/apiRequest";
import type { FeedPostData } from "@/components/feed/post-kind";

export type ProfileTab = "photos" | "stories" | "clips";

const PAGE_SIZE = 12;

// One tab of a profile: its posts, newest first, a page at a time.
// Call loadMore when the end of the list comes into view.
export function useProfilePosts(userId: string, kind: ProfileTab) {
  const [posts, setPosts] = useState<FeedPostData[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  const request = useRef(0);
  const cursor = useRef<FeedPostData | null>(null);

  const load = useCallback(
    async (reset = false) => {
      if (busy.current && !reset) return;
      const id = ++request.current;
      busy.current = true;
      setLoading(true);
      setError("");
      if (reset) {
        cursor.current = null;
        setPosts([]);
        setHasMore(true);
      }

      const query = new URLSearchParams({ kind, limit: String(PAGE_SIZE) });
      if (cursor.current) {
        query.set("before", cursor.current.createdAt);
        query.set("beforeId", cursor.current._id);
      }
      try {
        const data: { posts: FeedPostData[]; hasMore: boolean } = await apiRequest(
          `/api/profilepost/${userId}?${query}`,
          { cache: "no-store" },
          "These posts couldn't be loaded.",
        );
        if (id !== request.current) return; // a newer request replaced it
        cursor.current = data.posts.at(-1) || cursor.current;
        setPosts((prev) => {
          const seen = new Set(prev.map((p) => p._id));
          return [...prev, ...data.posts.filter((p) => !seen.has(p._id))];
        });
        setHasMore(data.hasMore);
      } catch (e) {
        if (id !== request.current) return;
        setError((e as Error).message);
      } finally {
        if (id === request.current) {
          busy.current = false;
          setLoading(false);
        }
      }
    },
    [userId, kind],
  );

  useEffect(() => {
    load(true);
  }, [load]);

  // Changes one post in place, e.g. after pinning it
  const update = useCallback((postId: string, change: Partial<FeedPostData>) => {
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...change } : p)));
  }, []);

  const loadMore = useCallback(() => load(false), [load]);
  const empty = posts.length === 0;
  const retry = useCallback(() => load(empty), [load, empty]);

  return { posts, hasMore, loading, error, loadMore, retry, update };
}
