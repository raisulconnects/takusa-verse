"use client";

import { useSession } from "next-auth/react";
import useSWR from "swr";
import Link from "next/link";
import Image from "next/image";
import timeAgo from "../../../lib/timeAgo";
import apiRequest from "../../../lib/apiRequest";
import getPostImages from "../../../lib/postImages";
import { Mail, FileText, MessageSquare, Clock, AlertCircle, Heart, Play, Images } from "lucide-react";

export default function Profile() {
  const { data: session } = useSession();

  const user = session?.user || {
    name: "John Doe",
    email: "john@example.com",
    role: "User",
  };

  const userInitials = (user?.name || "User")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const shouldFetch = !!session?.user?.id;

  // Throws on failure, so SWR sets `error`
  const fetcher = (url) =>
    apiRequest(url, undefined, "Your posts couldn't be loaded.");

  const { data, isLoading, error } = useSWR(
    shouldFetch ? `/api/profilepost/${session.user.id}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      keepPreviousData: true,
    }
  );

  const posts = data?.userPosts || [];

  return (
    <div className="min-h-[85vh] flex flex-col items-center px-4 py-10 max-w-3xl mx-auto space-y-8">
      {/* Profile Card Header */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm w-full text-slate-800 dark:text-slate-100">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 flex items-center justify-center text-white text-2xl font-extrabold shadow-lg shadow-rose-500/25 shrink-0">
            {userInitials}
          </div>

          {/* User Info */}
          <div className="space-y-2 text-center sm:text-left flex-1">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {user?.name}
              </h1>
              <span className="px-3 py-1 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-bold rounded-full uppercase tracking-wider">
                {user?.role || "Member"}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-rose-500" />
                <span>{user?.email}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-rose-500" />
                <span>{posts.length} {posts.length === 1 ? "Post" : "Posts"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User's Created Posts Section */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm w-full">
        <div className="flex items-center gap-2 mb-6">
          <FileText className="w-5 h-5 text-rose-500" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Your Stories
          </h2>
        </div>

        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
            <div className="h-20 bg-slate-100 dark:bg-slate-800 rounded-2xl" />
          </div>
        ) : error ? (
          <div className="flex items-center justify-center gap-2 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-semibold">
            <AlertCircle className="w-4 h-4" />
            <span>Error loading posts. Please try again.</span>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-10 text-slate-400 space-y-2">
            <FileText className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">No posts published yet</p>
            <p className="text-xs dark:text-slate-500">Your created stories will appear here.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {posts.map((post) => (
              <Link
                key={post._id}
                href={`/public-feed/${post._id}`}
                className="block p-5 bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700 rounded-2xl hover:bg-white dark:hover:bg-slate-800 hover:border-rose-300 dark:hover:border-rose-800 focus-visible:outline-2 focus-visible:outline-rose-500 transition-all duration-200 space-y-3"
              >
                <span className="sr-only">Open post: </span>
                {post.title && (
                  <h3 className="font-extrabold text-slate-900 dark:text-white text-base break-words">
                    {post.title}
                  </h3>
                )}
                {post.post && (
                  <p className="text-slate-700 dark:text-slate-300 text-sm font-medium leading-relaxed line-clamp-3 break-words">
                    {post.post}
                  </p>
                )}

                {(() => {
                  const images = getPostImages(post);
                  if (!images.length) return null;
                  return (
                    <div
                      className="relative rounded-xl overflow-hidden border border-slate-200/60 dark:border-slate-700"
                      style={{ backgroundColor: images[0].color }}
                    >
                      <Image
                        src={images[0].url}
                        alt={images[0].alt || "Post photo"}
                        width={640}
                        height={360}
                        className="w-full h-44 object-cover"
                      />
                      {images.length > 1 && (
                        <span className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/60 text-white text-[11px] font-bold">
                          <Images className="w-3.5 h-3.5" aria-hidden="true" />
                          {images.length}
                          <span className="sr-only">photos</span>
                        </span>
                      )}
                    </div>
                  );
                })()}
                {post.videoUrl && (
                  <div className="relative rounded-xl overflow-hidden bg-black">
                    <video
                      src={post.videoUrl}
                      preload="metadata"
                      muted
                      playsInline
                      tabIndex={-1}
                      aria-hidden="true"
                      className="w-full h-44 object-contain"
                    />
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="p-3 rounded-full bg-black/60 text-white">
                        <Play className="w-5 h-5 fill-current" />
                      </span>
                    </span>
                    <span className="sr-only">Video</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs font-semibold text-slate-500 dark:text-slate-400 border-t border-slate-200/40 dark:border-slate-700">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{timeAgo(post.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-4 text-rose-600 dark:text-rose-400">
                    <span className="flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5" />
                      {post.likes.length} {post.likes.length === 1 ? "Like" : "Likes"}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {post.commentCount} {post.commentCount === 1 ? "Comment" : "Comments"}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

