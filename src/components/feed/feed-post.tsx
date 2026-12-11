"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Heart, MessageCircle, MoreHorizontal } from "lucide-react";
import dynamic from "next/dynamic";
import PhotoGallery from "@/app/Components/PhotoGallery";
import ErrorNotice from "@/app/Components/ErrorNotice";
import { useFeedProvider } from "@/app/Providers/FeedProvider";
import { cn } from "@/lib/utils";
import apiRequest from "@/../lib/apiRequest";
import timeAgo from "@/../lib/timeAgo";
import { Avatar } from "@/components/ui/avatar";
import getPostImages from "@/../lib/postImages";
import { POST_MAX } from "@/../lib/limits";
import { exifLine, kindOf, videoPoster, type FeedPostData, type PostImage } from "./post-kind";

// The clip player (Video.js) is only downloaded once a clip is on the page.
// Until then, a black frame the same size holds its place.
const ClipPlayer = dynamic(() => import("./clip-player"), {
  ssr: false,
  loading: () => <div className="aspect-video w-full bg-black" />,
});

type SessionUser = { id?: string; role?: string };

// In the feed a long story shows its first lines, then a link to the rest
const STORY_PREVIEW = 360;
const STORY_LINES = 5;

// Paper, the same as the stories on the home page
const paper =
  "rounded-md bg-[#efe7da] text-umber shadow-[0_0_0_1px_rgb(70_50_30/0.08)] dark:bg-[#d4cabb] dark:shadow-none";

const quietButton =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

/**
 * One post, drawn by what it is: photos as prints, a clip on a strip of
 * film, a short note on a slip of paper, a story on a page.
 * `full` is the post's own page: the whole story, and no link to itself.
 */
export function FeedPost({
  post,
  full = false,
  commentCount = post.commentCount,
  onDeleted,
}: {
  post: FeedPostData;
  full?: boolean;
  commentCount?: number;
  onDeleted?: () => void;
}) {
  const feed = useFeedProvider();
  const router = useRouter();
  const { data } = useSession();
  const user = data?.user as SessionUser | undefined;
  const userId = user?.id;
  const href = `/explore/${post._id}`;
  const images: PostImage[] = getPostImages(post);

  const [savedText, setSavedText] = useState(post.post || "");
  // From the text as it is now, so an edited note can become a story
  const kind = kindOf({ ...post, post: savedText });
  const [editedText, setEditedText] = useState(post.post || "");
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  // Likes update at once and roll back if the server says no. "Liked" is
  // worked out on every render, so it is right even when the session loads late.
  const [likes, setLikes] = useState(post.likes);
  const [liking, setLiking] = useState(false);
  const isLiked = !!userId && likes.includes(userId);

  const isOwner = !!userId && post.user?._id === userId;
  const isAdmin = user?.role === "admin";

  // Pinned to the author's profile; only their own photo posts can be
  const [pinned, setPinned] = useState(!!post.pinnedAt);
  const [pinning, setPinning] = useState(false);
  const handlePin = async () => {
    if (pinning) return;
    const was = pinned;
    setActionError("");
    setPinning(true);
    setPinned(!was);
    try {
      await apiRequest(
        `/api/posts/${post._id}/pin`,
        {
          method: "PUT",
          headers: { "Content-type": "application/json" },
          body: JSON.stringify({ pinned: !was }),
        },
        "The pin couldn't be changed.",
      );
    } catch (e) {
      setPinned(was);
      setActionError((e as Error).message);
    } finally {
      setPinning(false);
    }
  };

  const refresh = () => {
    feed?.triggerRefreseh();
    router.refresh();
  };

  const handleLike = async () => {
    if (!userId || liking) return; // one toggle at a time
    const wasLiked = isLiked;
    const setLiked = (liked: boolean) =>
      setLikes((prev) => {
        const others = prev.filter((id) => id !== userId);
        return liked ? [...others, userId] : others;
      });
    setActionError("");
    setLiking(true);
    setLiked(!wasLiked);
    try {
      await apiRequest(`/api/posts/${post._id}`, { method: "PUT" }, "Your like couldn't be saved.");
    } catch (e) {
      setLiked(wasLiked);
      setActionError((e as Error).message);
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    setActionError("");
    try {
      await apiRequest(`/api/posts/${post._id}`, { method: "DELETE" }, "The post couldn't be deleted.");
    } catch (e) {
      // 404 means it is already gone, which is what was asked for
      if ((e as Error & { status?: number }).status !== 404) {
        setActionError((e as Error).message);
        return;
      }
    }
    if (onDeleted) return onDeleted();
    refresh();
  };

  const cancelEdit = () => {
    setEditedText(savedText);
    setActionError("");
    setIsEditing(false);
  };

  const handleEdit = async () => {
    if (editedText === savedText) return cancelEdit();
    if (!editedText.trim() && images.length === 0 && !post.videoUrl) {
      return setActionError("A post needs text, a photo or a clip.");
    }
    setSaving(true);
    setActionError("");
    try {
      await apiRequest(
        `/api/posts/edit/${post._id}`,
        {
          method: "PUT",
          headers: { "Content-type": "application/json" },
          body: JSON.stringify({ updatedText: editedText }),
        },
        "Your changes couldn't be saved.",
      );
      setSavedText(editedText);
      setIsEditing(false);
      refresh();
    } catch (e) {
      setActionError((e as Error).message); // the editor stays open
    } finally {
      setSaving(false);
    }
  };

  const editor = (
    <div>
      <textarea
        value={editedText}
        onChange={(e) => setEditedText(e.target.value)}
        aria-label="Edit the post's text"
        rows={4}
        maxLength={POST_MAX}
        autoFocus
        className="w-full resize-y rounded-md border border-slate-300 bg-white p-3 text-base leading-relaxed text-slate-900 focus:border-safelight focus:outline-none dark:border-white/15 dark:bg-tray dark:text-silver"
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          type="button"
          onClick={handleEdit}
          disabled={saving}
          className="rounded-md bg-safelight px-4 py-2 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight"
        >
          {saving ? "Saving…" : "Save changes"}
        </button>
        <button
          type="button"
          onClick={cancelEdit}
          disabled={saving}
          className={cn(quietButton, "px-2 py-2 text-sm text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
        >
          Cancel
        </button>
        <span className="film-edge ml-auto text-xs text-slate-500 dark:text-fog">
          {editedText.length}/{POST_MAX}
        </span>
      </div>
    </div>
  );

  // "Name · 2 hours ago", under a photo in the full-screen viewer
  const credit = `${post.user?.name || "Someone"} · ${timeAgo(post.createdAt)}`;

  // Title and text under photos or a clip, like a caption under a print
  const caption =
    isEditing ? (
      <div className="mt-4">{editor}</div>
    ) : post.title || savedText ? (
      <div className="mt-4">
        {post.title && (
          <h2 className="text-xl font-semibold text-slate-900 dark:text-silver">{post.title}</h2>
        )}
        {savedText && (
          <p className="mt-1 whitespace-pre-line break-words leading-relaxed text-slate-700 dark:text-slate-300">
            {savedText}
          </p>
        )}
      </div>
    ) : null;

  let body: ReactNode;
  if (kind === "photos") {
    const count = images.length;
    const camera = exifLine(images[0]?.exif);
    body = (
      <>
        <PhotoGallery images={images} caption={post.title || savedText} credit={credit} />
        {(count > 1 || camera) && (
          <p className="film-edge mt-2 text-xs text-amber-600 dark:text-amber-400/80">
            {count > 1 && <span>▸ {count} photos</span>}
            {count > 1 && camera && <span aria-hidden>&ensp;&ensp;</span>}
            {camera && <span>{camera}</span>}
          </p>
        )}
        {caption}
      </>
    );
  } else if (kind === "clip") {
    const label = post.title || savedText.slice(0, 120) || "A clip";
    const src = post.videoUrl!;
    body = (
      <>
        {/* Older posts can have photos as well as the clip; show both */}
        {images.length > 0 && (
          <PhotoGallery images={images} className="mb-1" caption={post.title || savedText} credit={credit} />
        )}
        <div className="overflow-hidden rounded-md bg-black">
          {/* The post's own page gets every control; the feed a slim bar */}
          <ClipPlayer src={src} poster={videoPoster(src)} label={label} variant={full ? "full" : "feed"} />
        </div>
        {caption}
      </>
    );
  } else if (isEditing) {
    body = editor;
  } else if (kind === "note") {
    // A slip of paper, tilted a little; which way depends on the post
    const tilt = parseInt(post._id.slice(-1), 16) % 2 ? "rotate-[0.7deg]" : "-rotate-[0.7deg]";
    body = (
      <div>
        <p
          className={cn(
            paper,
            tilt,
            "display inline-block max-w-full whitespace-pre-line break-words px-6 py-5 text-3xl sm:text-4xl",
          )}
        >
          {savedText}
        </p>
      </div>
    );
  } else {
    // Long by length, or by lines (a short poem can still be cut off)
    const long =
      !full && (savedText.length > STORY_PREVIEW || savedText.split("\n").length > STORY_LINES);
    const page = (
      <>
        {post.title && <h2 className="display text-4xl text-umber sm:text-5xl">{post.title}</h2>}
        {savedText && (
          <p
            className={cn(
              "whitespace-pre-line break-words text-base leading-[1.75] text-slate-700 sm:text-[1.05rem]",
              post.title && "mt-5",
              long && "line-clamp-6",
            )}
          >
            {savedText}
          </p>
        )}
        {long && (
          <span className="mt-4 inline-block text-sm font-semibold text-safelight underline underline-offset-4">
            Read the story
          </span>
        )}
      </>
    );
    body = full ? (
      <div className={cn(paper, "px-6 py-8 sm:px-10 sm:py-10")}>{page}</div>
    ) : (
      <Link
        href={href}
        className={cn(
          paper,
          "block px-6 py-8 transition-colors hover:bg-[#f3ece1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight sm:px-10 sm:py-10 dark:hover:bg-[#dcd3c5]",
        )}
      >
        {page}
      </Link>
    );
  }

  const name = post.user?.name || "Someone";
  const profileHref = post.user?._id ? `/profile/${post.user._id}` : null;
  const likeWord = likes.length === 1 ? "like" : "likes";
  const comments = commentCount ?? 0;
  const commentWord = comments === 1 ? "comment" : "comments";

  return (
    <article className="mb-5 rounded-lg border border-[#e4dbcd] bg-[#fdfbf7] p-4 sm:p-5 dark:border-white/10 dark:bg-tray">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {/* The picture repeats the name, so only the name is a link for
              screen readers; both open the profile */}
          {profileHref ? (
            <Link href={profileHref} tabIndex={-1} aria-hidden className="shrink-0 rounded-md hover:opacity-85">
              <Avatar name={name} src={post.user?.avatar?.url} colorKey={post.user?._id} />
            </Link>
          ) : (
            <Avatar name={name} colorKey={post.user?._id} />
          )}
          <div className="min-w-0">
            <p className="truncate text-sm">
              {profileHref ? (
                <Link
                  href={profileHref}
                  className={cn(quietButton, "font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-silver")}
                >
                  {name}
                </Link>
              ) : (
                <span className="font-semibold text-slate-900 dark:text-silver">{name}</span>
              )}
              {post.user?.role === "admin" && (
                <span className="film-edge ml-2 text-xs text-slate-500 dark:text-fog">admin</span>
              )}
            </p>
            <time dateTime={post.createdAt} className="block text-xs text-slate-500 dark:text-fog">
              {timeAgo(post.createdAt)}
            </time>
          </div>
        </div>
        {(isOwner || isAdmin) && !isEditing && (
          <PostMenu
            canEdit={isOwner}
            deleteLabel={isOwner ? "Delete post" : "Delete as admin"}
            onEdit={() => setIsEditing(true)}
            onDelete={handleDelete}
            pinLabel={isOwner && kind === "photos" ? (pinned ? "Unpin from profile" : "Pin to profile") : undefined}
            onPin={handlePin}
          />
        )}
      </header>

      {body}

      {post.tags && post.tags.length > 0 && (
        <ul aria-label="Tags" className="mt-4 flex flex-wrap gap-x-3 gap-y-1">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/explore?tag=${encodeURIComponent(tag)}`}
                className={cn(quietButton, "film-edge text-sm text-slate-600 hover:text-safelight dark:text-fog dark:hover:text-silver")}
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <ErrorNotice message={actionError} className="mt-4" />

      <footer className="mt-4 flex items-center gap-6 border-t border-[#ebe3d6] pt-3 dark:border-white/10">
        <button
          type="button"
          onClick={handleLike}
          disabled={!userId || liking}
          aria-pressed={isLiked}
          aria-label={`Like, ${likes.length} ${likeWord}`}
          className={cn(
            quietButton,
            "flex items-center gap-1.5 py-1 text-sm transition-colors disabled:cursor-default",
            isLiked ? "text-safelight" : "text-slate-600 hover:text-safelight dark:text-fog dark:hover:text-silver",
          )}
        >
          <Heart aria-hidden className={cn("size-5", isLiked && "fill-current")} />
          <span className="film-edge">{likes.length}</span>
        </button>
        {full ? (
          <a
            href="#comments"
            className={cn(quietButton, "flex items-center gap-1.5 py-1 text-sm text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
            aria-label={`${comments} ${commentWord}`}
          >
            <MessageCircle aria-hidden className="size-5" />
            <span className="film-edge">{comments}</span>
          </a>
        ) : (
          <Link
            href={href}
            className={cn(quietButton, "flex items-center gap-1.5 py-1 text-sm text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
            aria-label={`${comments} ${commentWord}, open the post`}
          >
            <MessageCircle aria-hidden className="size-5" />
            <span className="film-edge">{comments}</span>
          </Link>
        )}
      </footer>
    </article>
  );
}

// The owner's (or an admin's) actions, behind a "…" button. Deleting asks
// once more inside the menu.
function PostMenu({
  canEdit,
  deleteLabel,
  onEdit,
  onDelete,
  pinLabel,
  onPin,
}: {
  canEdit: boolean;
  deleteLabel: string;
  onEdit: () => void;
  onDelete: () => void;
  // Shown on the owner's photo posts
  pinLabel?: string;
  onPin?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const close = (refocus = false) => {
    setOpen(false);
    setConfirming(false);
    if (refocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    wrapRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item =
    "block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none dark:hover:bg-white/[0.06] dark:focus-visible:bg-white/[0.06]";

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label="Post options"
        className={cn(quietButton, "grid size-8 place-items-center text-slate-500 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
      >
        <MoreHorizontal aria-hidden className="size-5" />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Post options"
          className="absolute top-full right-0 z-20 mt-1 w-52 overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-lg dark:border-white/15 dark:bg-tray"
        >
          {confirming ? (
            <>
              <p className="px-4 py-2 text-sm text-slate-600 dark:text-fog">Delete this post for good?</p>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  onDelete();
                }}
                className={cn(item, "font-semibold text-safelight")}
              >
                Yes, delete it
              </button>
              <button type="button" role="menuitem" onClick={() => close(true)} className={cn(item, "text-slate-700 dark:text-silver")}>
                Keep it
              </button>
            </>
          ) : (
            <>
              {canEdit && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    onEdit();
                  }}
                  className={cn(item, "text-slate-700 dark:text-silver")}
                >
                  Edit text
                </button>
              )}
              {pinLabel && onPin && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close(true);
                    onPin();
                  }}
                  className={cn(item, "text-slate-700 dark:text-silver")}
                >
                  {pinLabel}
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setConfirming(true);
                  // Move focus to the first choice of the question
                  requestAnimationFrame(() =>
                    wrapRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus(),
                  );
                }}
                className={cn(item, "text-safelight")}
              >
                {deleteLabel}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
