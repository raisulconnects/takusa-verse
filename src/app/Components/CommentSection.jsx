"use client";

import { useCallback, useEffect, useState } from "react";
import { Avatar } from "@/components/ui/avatar";
import { SpringList } from "@/components/ui/spring-list";
import { useSession } from "next-auth/react";
import Comment from "@/app/Components/Comment";
import { Loader2 } from "lucide-react";
import apiRequest from "../../../lib/apiRequest";
import { COMMENT_MAX } from "../../../lib/limits";
import ErrorNotice from "./ErrorNotice";

// The conversation under a post: a place to write, then the comments, which
// spring in one after another as they scroll into view.
export default function CommentSection({ postId, onCountChange }) {
  const { data: session } = useSession();
  const [inputComment, setInputComment] = useState("");
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true); // the first load
  const [posting, setPosting] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [postError, setPostError] = useState("");

  const loadComments = useCallback(async () => {
    try {
      const data = await apiRequest(`/api/comments?postId=${postId}`, { cache: "no-store" }, "Comments couldn't be loaded.");
      const list = Array.isArray(data?.data) ? data.data : [];
      setComments(list);
      onCountChange?.(list.length);
      setLoadError("");
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [postId, onCountChange]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  const handleCommentPost = async () => {
    if (!inputComment.trim() || posting) return;
    if (!session?.user?.id) return setPostError("You need to be logged in to comment.");

    try {
      setPosting(true);
      setPostError("");
      await apiRequest(
        "/api/comments",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ comment: inputComment, postId }),
        },
        "Your comment couldn't be posted."
      );
      setInputComment("");
      await loadComments();
    } catch (err) {
      setPostError(err.message); // the typed text is kept
    } finally {
      setPosting(false);
    }
  };

  const userName = session?.user?.name || "You";
  const left = COMMENT_MAX - inputComment.length;

  return (
    <div className="mt-6">
      {/* Write: Enter posts, Shift+Enter starts a new line */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCommentPost();
        }}
        className="flex gap-3.5"
      >
        <Avatar
          name={userName}
          src={session?.user?.avatar}
          colorKey={session?.user?.id}
          px={64}
          className="mt-1 size-8 shrink-0 text-[11px]"
        />
        <div className="min-w-0 flex-1">
          <textarea
            value={inputComment}
            onChange={(e) => setInputComment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleCommentPost();
              }
            }}
            rows={2}
            placeholder="Add to the conversation…"
            aria-label="Write a comment"
            maxLength={COMMENT_MAX}
            className="block w-full resize-none border-0 border-b border-slate-300 bg-transparent px-0 pt-1.5 pb-2 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-safelight focus:ring-0 focus:outline-none dark:border-white/15 dark:text-silver dark:placeholder:text-fog/80 dark:focus:border-safelight"
          />
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="film-edge text-xs text-slate-500 dark:text-fog">
              {inputComment ? `${left} left` : "Enter to post · Shift+Enter for a new line"}
            </span>
            <button
              type="submit"
              disabled={posting || !inputComment.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-safelight px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-600 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
            >
              {posting && <Loader2 aria-hidden className="size-3.5 animate-spin" />}
              {posting ? "Posting" : "Post"}
            </button>
          </div>
        </div>
      </form>

      <ErrorNotice message={postError} className="mt-3" />
      <ErrorNotice message={loadError} className="mt-3">
        <button type="button" onClick={loadComments} className="shrink-0 cursor-pointer font-bold underline">
          Try again
        </button>
      </ErrorNotice>

      <div aria-live="polite" className="mt-6">
        {loading ? (
          <div role="status" aria-label="Loading comments" className="divide-y divide-slate-200 motion-safe:animate-pulse dark:divide-white/[0.08]">
            {[0, 1].map((i) => (
              <div key={i} className="flex gap-3.5 py-5">
                <div className="size-8 shrink-0 rounded-md bg-slate-200 dark:bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-32 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
                  <div className="h-4 w-3/4 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError && comments.length === 0 ? null : comments.length === 0 ? (
          <p className="border-t border-slate-200 pt-8 text-slate-600 dark:border-white/[0.08] dark:text-fog">
            No comments yet. Say what this moment brings back for you.
          </p>
        ) : (
          <SpringList
            label="Comments"
            className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-white/[0.08] dark:border-white/[0.08]"
          >
            {comments.map((cmnt) => (
              <Comment key={cmnt._id} comment={cmnt} commentsUpdater={loadComments} />
            ))}
          </SpringList>
        )}
      </div>
    </div>
  );
}
