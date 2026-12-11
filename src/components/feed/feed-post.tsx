"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, MessageCircle, MoreHorizontal } from "lucide-react";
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
const DROP_CAP_MIN = 160; // characters

// Body text, set for reading
const prose = "max-w-prose whitespace-pre-line break-words leading-[1.75] text-slate-700 dark:text-slate-300";

const quietButton =
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

/**
 * One post, set like a page of a photo magazine: no box around it, photos
 * large, titles in the display type, a short note as a pull quote, a story
 * as a short article with a drop cap. A byline printed like a film's edge
 * above, likes, comments and tags on one quiet line below.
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

  // Title and text under photos or a clip, like a caption under a print in
  // a magazine: the title large in the display type, the text after it
  const caption =
    isEditing ? (
      <div className="mt-6">{editor}</div>
    ) : post.title || savedText ? (
      <div className="mt-6">
        {post.title && (
          <h2 className="display text-4xl text-slate-900 sm:text-5xl dark:text-silver">
            {full ? post.title : <TitleLink href={href}>{post.title}</TitleLink>}
          </h2>
        )}
        {savedText && (
          <p className={cn(prose, post.title && "mt-3")}>{savedText}</p>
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
          <p className="film-edge mt-2.5 flex flex-wrap gap-x-4 text-xs text-slate-500 dark:text-fog">
            {count > 1 && <span className="text-safelight/90">▸ {count} photos</span>}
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
        <div className="overflow-hidden rounded-[3px] bg-black">
          {/* The post's own page gets every control; the feed a slim bar */}
          <ClipPlayer src={src} poster={videoPoster(src)} label={label} variant={full ? "full" : "feed"} />
        </div>
        {caption}
      </>
    );
  } else if (isEditing) {
    body = editor;
  } else if (kind === "note") {
    // A short note is set like a pull quote
    body = (
      <blockquote className="border-l-2 border-safelight pl-5 sm:pl-7">
        <p className="display whitespace-pre-line break-words text-3xl text-slate-900 sm:text-[2.6rem] dark:text-silver">
          {savedText}
        </p>
      </blockquote>
    );
  } else {
    // A story reads like a short article: a headline, then the text with a
    // drop cap. Long by length, or by lines (a short poem can still be cut off).
    const long =
      !full && (savedText.length > STORY_PREVIEW || savedText.split("\n").length > STORY_LINES);
    // A drop cap needs a few lines beside it; a one-liner doesn't get one
    const dropCap = savedText.length >= DROP_CAP_MIN && /^[\p{L}\p{N}]/u.test(savedText);
    const text = savedText && (
      <p
        className={cn(
          prose,
          "text-[1.075rem] sm:text-lg",
          post.title && "mt-5",
          // The first letter dropped, in the display type and safelight
          // red; flow-root keeps it inside the paragraph
          dropCap &&
            "flow-root first-letter:float-left first-letter:mt-1 first-letter:mr-2.5 first-letter:text-[3.6em] first-letter:leading-[0.8] first-letter:font-extrabold first-letter:text-safelight first-letter:[font-stretch:62%]",
          long && "line-clamp-6",
        )}
      >
        {savedText}
      </p>
    );
    body = (
      <>
        {post.title && (
          <h2 className="display text-5xl text-slate-900 sm:text-6xl dark:text-silver">
            {full ? post.title : <TitleLink href={href}>{post.title}</TitleLink>}
          </h2>
        )}
        {/* With no title to click, the text itself opens the story */}
        {text && !full && !post.title ? (
          <Link
            href={href}
            className={cn(quietButton, "block transition-opacity hover:opacity-80")}
          >
            {text}
          </Link>
        ) : (
          text
        )}
        {long && (
          <Link
            href={href}
            className={cn(quietButton, "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-safelight hover:underline hover:underline-offset-4")}
          >
            Read the story
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </>
    );
  }

  const name = post.user?.name || "Someone";
  const profileHref = post.user?._id ? `/profile/${post.user._id}` : null;
  const likeWord = likes.length === 1 ? "like" : "likes";
  const comments = commentCount ?? 0;
  const commentWord = comments === 1 ? "comment" : "comments";
  const action = cn(quietButton, "flex items-center gap-1.5 py-1 text-sm transition-colors");

  return (
    <article className={cn(!full && "border-b border-slate-200 py-10 sm:py-12 dark:border-white/[0.08]")}>
      {/* The byline, printed along the edge: name, when */}
      <header className="mb-5 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* The picture repeats the name, so only the name is a link for
              screen readers; both open the profile */}
          {profileHref ? (
            <Link href={profileHref} tabIndex={-1} aria-hidden className="shrink-0 rounded-sm hover:opacity-85">
              <Avatar name={name} src={post.user?.avatar?.url} colorKey={post.user?._id} px={56} className="size-7 text-[10px]" />
            </Link>
          ) : (
            <Avatar name={name} colorKey={post.user?._id} px={56} className="size-7 text-[10px]" />
          )}
          <p className="flex min-w-0 items-baseline gap-2 text-sm">
            {profileHref ? (
              <Link
                href={profileHref}
                className={cn(quietButton, "truncate font-semibold text-slate-900 hover:underline hover:underline-offset-4 dark:text-silver")}
              >
                {name}
              </Link>
            ) : (
              <span className="truncate font-semibold text-slate-900 dark:text-silver">{name}</span>
            )}
            {post.user?.role === "admin" && <span className="film-edge text-xs text-slate-500 dark:text-fog">admin</span>}
            <span aria-hidden className="text-slate-400 dark:text-fog/70">·</span>
            <time dateTime={post.createdAt} className="film-edge shrink-0 text-xs text-slate-500 dark:text-fog">
              {timeAgo(post.createdAt)}
            </time>
          </p>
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

      <ErrorNotice message={actionError} className="mt-4" />

      {/* Likes, comments and tags on one quiet line */}
      <footer className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button
          type="button"
          onClick={handleLike}
          disabled={!userId || liking}
          aria-pressed={isLiked}
          aria-label={`Like, ${likes.length} ${likeWord}`}
          className={cn(
            action,
            "disabled:cursor-default",
            isLiked ? "text-safelight" : "text-slate-600 hover:text-safelight dark:text-fog dark:hover:text-silver",
          )}
        >
          <Heart aria-hidden className={cn("size-[1.15rem]", isLiked && "fill-current")} />
          <span className="film-edge">{likes.length}</span>
        </button>
        {full ? (
          <a
            href="#comments"
            className={cn(action, "text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
            aria-label={`${comments} ${commentWord}`}
          >
            <MessageCircle aria-hidden className="size-[1.15rem]" />
            <span className="film-edge">{comments}</span>
          </a>
        ) : (
          <Link
            href={href}
            className={cn(action, "text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver")}
            aria-label={`${comments} ${commentWord}, open the post`}
          >
            <MessageCircle aria-hidden className="size-[1.15rem]" />
            <span className="film-edge">{comments}</span>
          </Link>
        )}
        {post.tags && post.tags.length > 0 && (
          <ul aria-label="Tags" className="flex flex-wrap gap-x-3 gap-y-1 sm:ml-auto">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/explore?tag=${encodeURIComponent(tag)}`}
                  className={cn(quietButton, "film-edge text-sm text-slate-500 hover:text-safelight dark:text-fog dark:hover:text-silver")}
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </footer>
    </article>
  );
}

// A headline that opens the post, underlined on hover
function TitleLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-sm decoration-safelight decoration-2 underline-offset-[0.12em] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-safelight"
    >
      {children}
    </Link>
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
