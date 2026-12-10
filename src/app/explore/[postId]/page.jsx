"use client";

import React, { useEffect, useState } from "react";
import { FeedPost } from "@/components/feed/feed-post";
import CommentSection from "@/app/Components/CommentSection";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

function BackToFeed() {
  return (
    <Link
      href="/explore"
      className="inline-flex items-center gap-2 rounded-sm text-sm text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight dark:text-fog dark:hover:text-silver"
    >
      <ArrowLeft aria-hidden className="w-4 h-4" />
      <span>Back to Explore</span>
    </Link>
  );
}

function StatusCard({ title, message, children }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-24 sm:px-6">
      <h1 className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">{title}</h1>
      <p className="mt-4 text-lg text-slate-600 dark:text-slate-300">{message}</p>
      <div className="mt-8 flex flex-wrap items-center gap-6">{children}</div>
    </main>
  );
}

export default function ShowPosts({ params }) {
  const { postId } = React.use(params);
  const router = useRouter();
  const [result, setResult] = useState({ status: "loading", post: null });
  const [attempt, setAttempt] = useState(0);
  // Kept up to date by the comment section
  const [commentCount, setCommentCount] = useState();

  useEffect(() => {
    let ignore = false; // drop responses for a previous post or attempt
    const update = (status, post = null) => {
      if (!ignore) setResult({ status, post });
    };

    const fetchData = async () => {
      update("loading");
      try {
        const res = await fetch(`/api/posts/${postId}`, { cache: "no-store" });

        // The session is no longer valid, same handling as the feed
        if (res.status === 401) return signOut({ callbackUrl: "/login" });
        if (res.status === 404 || res.status === 400) return update("notFound");
        if (!res.ok) throw new Error("Failed to fetch post");

        const data = await res.json();
        update("ready", data.OnePost);
      } catch (err) {
        console.error("Error fetching post:", err);
        update("error");
      }
    };

    fetchData();
    return () => {
      ignore = true;
    };
  }, [postId, attempt]);

  const { status, post } = result;

  // The layout can only say "Post"; once it's loaded, name the tab after it
  useEffect(() => {
    if (status !== "ready" || !post) return;
    const text = (post.title || post.post || "").split(/\s+/).filter(Boolean).join(" ");
    const name = text
      ? text.length > 60
        ? `${text.slice(0, 57).trimEnd()}…`
        : text
      : `Post by ${post.user?.name || "someone"}`;
    document.title = `${name} · Takusa Verse`;
  }, [status, post]);

  if (status === "notFound") {
    return (
      <StatusCard
        title="This post isn't here."
        message="It may have been deleted, or the link is wrong."
      >
        <BackToFeed />
      </StatusCard>
    );
  }

  if (status === "error") {
    return (
      <StatusCard
        title="This post didn't load."
        message="Check your connection and try again."
      >
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="rounded-md bg-safelight px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight cursor-pointer"
        >
          Try again
        </button>
        <BackToFeed />
      </StatusCard>
    );
  }

  if (status !== "ready") {
    return (
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 sm:px-6 sm:pt-10" aria-busy="true">
        <div role="status" aria-label="Loading the post" className="motion-safe:animate-pulse">
          <div className="mb-8 h-4 w-32 rounded-sm bg-slate-200 dark:bg-tray" />
          <div className="rounded-lg border border-[#e4dbcd] bg-[#fdfbf7] dark:border-white/10 dark:bg-tray p-4 sm:p-5">
            <div className="mb-4 h-4 w-40 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
            <div className="aspect-[3/2] rounded-md bg-slate-200 dark:bg-white/[0.06]" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 sm:px-6 sm:pt-10">
      <BackToFeed />
      <div className="mt-6">
        <FeedPost
          key={post._id}
          post={post}
          full
          commentCount={commentCount}
          onDeleted={() => router.replace("/explore")}
        />
      </div>

      {/* The comments get their own redesign in the next phase */}
      <section
        id="comments"
        aria-labelledby="comments-title"
        className="mt-6 scroll-mt-24 border-t border-slate-200 pt-8 dark:border-white/[0.08]"
      >
        <h2 id="comments-title" className="display text-3xl text-slate-900 dark:text-silver">
          Comments
        </h2>
        <CommentSection postId={post._id} onCountChange={setCommentCount} />
      </section>
    </main>
  );
}
