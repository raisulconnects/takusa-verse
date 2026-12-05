"use client";

import React, { useEffect, useState } from "react";
import Post from "@/app/Components/Post";
import CommentSection from "@/app/Components/CommentSection";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  FileQuestion,
  MessageSquare,
  RotateCcw,
} from "lucide-react";

function BackToFeed() {
  return (
    <Link
      href="/public-feed"
      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-bold shadow-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
    >
      <ArrowLeft className="w-4 h-4" />
      <span>Back to Feed</span>
    </Link>
  );
}

function StatusCard({ icon: Icon, title, message, children }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 p-8 rounded-3xl max-w-md w-full shadow-sm text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-500 dark:text-rose-400">
          <Icon className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          {title}
        </h1>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {message}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {children}
        </div>
      </div>
    </div>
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

  if (status === "notFound") {
    return (
      <StatusCard
        icon={FileQuestion}
        title="Post not found"
        message="This post may have been deleted, or the link is incorrect."
      >
        <BackToFeed />
      </StatusCard>
    );
  }

  if (status === "error") {
    return (
      <StatusCard
        icon={AlertCircle}
        title="Couldn't load this post"
        message="Something went wrong. Check your connection and try again."
      >
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Try again</span>
        </button>
        <BackToFeed />
      </StatusCard>
    );
  }

  if (status !== "ready") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6">
        <div className="bg-white/80 dark:bg-slate-900/80 border border-slate-200/60 dark:border-slate-800 p-8 rounded-3xl animate-pulse space-y-4 max-w-2xl w-full shadow-xs">
          <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded-full w-1/4" />
          <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-lg w-3/4" />
          <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[85vh] flex flex-col items-center py-8 px-4">
      <div className="w-full max-w-2xl space-y-6">
        {/* Back Link */}
        <BackToFeed />

        {/* Post Card */}
        <Post
          key={post._id}
          post={post}
          commentCount={commentCount}
          onDeleted={() => router.replace("/public-feed")}
        />

        {/* Dedicated Comments Card */}
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-5 h-5 text-rose-500" />
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
              Discussion & Comments
            </h2>
          </div>

          <CommentSection postId={post._id} onCountChange={setCommentCount} />
        </div>
      </div>
    </div>
  );
}
