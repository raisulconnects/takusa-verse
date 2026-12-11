"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { motion, useReducedMotion } from "motion/react";
import { ImageOff, Mail, PenLine, Play } from "lucide-react";
import { PhotoViewer } from "@/app/Components/PhotoGallery";
import ErrorNotice from "@/app/Components/ErrorNotice";
import { Avatar } from "@/components/ui/avatar";
import { kindOf, videoPoster, type FeedPostData, type PostImage } from "@/components/feed/post-kind";
import apiRequest from "@/../lib/apiRequest";
import getPostImages from "@/../lib/postImages";
import timeAgo from "@/../lib/timeAgo";
import { PINS_MAX } from "@/../lib/limits";
import { cn } from "@/lib/utils";
import { FeaturedStrip } from "./featured-strip";
import { PhotoGrid } from "./photo-grid";
import { EditProfile } from "./edit-profile";
import { useProfilePosts, type ProfileTab } from "./use-profile-posts";
import { count, cropped, monthYear } from "./media";

type Profile = {
  id: string;
  name: string;
  role: string | null;
  bio: string;
  avatar: string | null;
  cover: Cover | null;
  joinedAt: string | null;
  email?: string;
  isSelf: boolean;
};
type Cover = { postId: string; url: string; color?: string | null };
type Stats = { posts: number; photoPosts: number; stories: number; clips: number; photos: number; likes: number };
type PinnedPost = { _id: string; title?: string; images?: PostImage[]; imageUrl?: string; createdAt?: string };
type ProfileData = { profile: Profile; stats: Stats; pinned: PinnedPost[] };

// What the full-screen viewer is showing, if anything
type Viewing = { images: PostImage[]; caption: string; postId: string; createdAt?: string };

const TABS: { tab: ProfileTab; label: string }[] = [
  { tab: "photos", label: "Photos" },
  { tab: "stories", label: "Stories" },
  { tab: "clips", label: "Clips" },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";

const plural = (n: number, one: string, many: string) => `${count(n)} ${n === 1 ? one : many}`;

// A member's profile: who they are, the photos they pinned, and their posts
// by kind. Your own profile adds your email, Edit profile and pins.
export function ProfileView({ userId }: { userId: string }) {
  const { data, error, isLoading, mutate } = useSWR<ProfileData>(
    `/api/users/${userId}`,
    (url: string) => apiRequest(url, { cache: "no-store" }, "This profile couldn't be loaded."),
    { revalidateOnFocus: false },
  );
  const [editing, setEditing] = useState(false);
  const [viewing, setViewing] = useState<Viewing | null>(null);
  const [pinError, setPinError] = useState("");
  const [coverError, setCoverError] = useState("");

  if (error) {
    const missing = (error as Error & { status?: number }).status === 404;
    return (
      <div className="mx-auto max-w-5xl px-4 py-20 text-center">
        <p className="display text-4xl text-slate-900 dark:text-silver">
          {missing ? "No one here." : "This profile didn't load."}
        </p>
        <p className="mt-3 text-slate-600 dark:text-slate-300">
          {missing ? "This member may have left. " : "Please try again in a moment. "}
          <Link href="/explore" className="underline underline-offset-4 hover:text-safelight">
            Back to Explore
          </Link>
        </p>
      </div>
    );
  }
  if (isLoading || !data) return <ProfileSkeleton />;

  const { profile, stats, pinned } = data;
  const credit = (createdAt?: string) => `${profile.name}${createdAt ? ` · ${timeAgo(createdAt)}` : ""}`;

  const open = (post: { _id: string; title?: string; post?: string; createdAt?: string } & Pick<FeedPostData, "images" | "imageUrl">) => {
    const images = getPostImages(post);
    if (images.length) {
      setViewing({ images, caption: post.title || post.post || "", postId: post._id, createdAt: post.createdAt });
    }
  };

  // Pins change the strip at once, then the profile is reloaded from the server
  const togglePin = async (postId: string, pin: boolean, onDone?: (pinned: boolean) => void) => {
    setPinError("");
    onDone?.(pin);
    try {
      await apiRequest(
        `/api/posts/${postId}/pin`,
        { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pinned: pin }) },
        "The pin couldn't be changed.",
      );
    } catch (e) {
      onDone?.(!pin);
      setPinError((e as Error).message);
    }
    mutate();
  };

  // The cover changes at once, then the profile is reloaded from the server
  const setCover = async (cover: Cover | null) => {
    setCoverError("");
    const before = profile.cover;
    mutate((current) => current && { ...current, profile: { ...current.profile, cover } }, { revalidate: false });
    try {
      await apiRequest(
        "/api/users/me",
        { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ coverPostId: cover?.postId ?? null }) },
        "The cover couldn't be changed.",
      );
    } catch (e) {
      mutate((current) => current && { ...current, profile: { ...current.profile, cover: before } }, { revalidate: false });
      setCoverError((e as Error).message);
    }
    mutate();
  };

  const prints = pinned
    .map((post) => {
      const first = getPostImages(post)[0];
      return first
        ? { id: post._id, src: cropped(first.url, 720, 480), alt: first.alt || post.title || "Pinned photo", color: first.color, title: post.title }
        : null;
    })
    .filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <div className="pb-16">
      <ProfileCover cover={profile.cover} onRemove={profile.isSelf ? () => setCover(null) : undefined} />
      <div className="mx-auto max-w-5xl px-4">
        <ProfileHeader profile={profile} stats={stats} onEdit={() => setEditing(true)} />
        <ErrorNotice message={coverError} className="mt-4" />

        <ProfileTabs
          userId={profile.id}
          stats={stats}
          isSelf={profile.isSelf}
          name={profile.name}
          pinsFull={pinned.length >= PINS_MAX}
          onOpen={open}
          onTogglePin={togglePin}
          coverId={profile.cover?.postId ?? null}
          onSetCover={setCover}
        />

        <ErrorNotice message={pinError} className="mt-4" />

        {/* Pinned photos, fanned out at the foot: the member's own choice, up to six */}
        {(prints.length > 0 || profile.isSelf) && (
          <section aria-labelledby="pinned-heading" className="mt-16 border-t border-slate-200 pt-10 dark:border-white/[0.08]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="pinned-heading" className="display text-3xl text-slate-900 sm:text-4xl dark:text-silver">
                {profile.isSelf ? "Your pinned photos" : `Pinned by ${profile.name}`}
              </h2>
              {prints.length > 0 && (
                <p className="film-edge text-sm text-slate-500 dark:text-fog">
                  {prints.length}/{PINS_MAX} pinned
                </p>
              )}
            </div>
            {prints.length > 0 ? (
              <FeaturedStrip prints={prints} onOpen={(i) => open(pinned[i])} className="mt-6" />
            ) : (
              <p className="mt-4 rounded-md border border-dashed border-slate-300 px-5 py-6 text-sm text-slate-600 dark:border-white/15 dark:text-fog">
                Pin up to {PINS_MAX} photo posts to feature them here. Use the pin on a photo above, or{" "}
                <span className="whitespace-nowrap">“Pin to profile”</span> in a post&apos;s ⋯ menu.
              </p>
            )}
          </section>
        )}

        {viewing && (
          <PhotoViewer
            images={viewing.images}
            startAt={0}
            caption={viewing.caption}
            credit={credit(viewing.createdAt)}
            postHref={`/explore/${viewing.postId}`}
            onClose={() => setViewing(null)}
          />
        )}

        {editing && (
          <EditProfile
            profile={profile}
            onClose={() => setEditing(false)}
            onSaved={(saved) => {
              setEditing(false);
              mutate((current) => current && { ...current, profile: { ...current.profile, ...saved } }, { revalidate: true });
            }}
          />
        )}
      </div>
    </div>
  );
}

// Across the top: the photo the member chose as their cover, dimmed like a
// print on the darkroom wall and fading into the page. Without one, the glow
// of the safelight. The photo is decorative; its post is in the grid below.
function ProfileCover({ cover, onRemove }: { cover: Cover | null; onRemove?: () => void }) {
  return (
    <div className={cn("relative w-full overflow-hidden", cover ? "h-48 sm:h-64 lg:h-80" : "h-32 sm:h-40")}>
      <div aria-hidden className="absolute inset-0">
        {cover ? (
          <>
            <div className="absolute inset-0" style={{ backgroundColor: cover.color ?? undefined }} />
            {/* eslint-disable-next-line @next/next/no-img-element -- a wide Cloudinary crop, decorative */}
            <img
              src={cropped(cover.url, 1920, 640)}
              alt=""
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-80 dark:opacity-60"
            />
          </>
        ) : (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,rgb(192_57_43/0.18),transparent_70%)] dark:bg-[radial-gradient(ellipse_70%_100%_at_50%_0%,rgb(192_57_43/0.3),transparent_70%)]" />
        )}
        {/* Fades into the page below */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[var(--background)]" />
      </div>
      {cover && onRemove && (
        <div className="relative mx-auto flex max-w-5xl justify-end px-4 pt-4">
          <button
            type="button"
            onClick={onRemove}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md bg-black/55 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:bg-black/70",
              focusRing,
            )}
          >
            <ImageOff aria-hidden className="size-3.5" />
            Remove cover
          </button>
        </div>
      )}
    </div>
  );
}

function ProfileHeader({ profile, stats, onEdit }: { profile: Profile; stats: Stats; onEdit: () => void }) {
  return (
    <header className="relative -mt-14 sm:-mt-16">
      {/* The picture sits half over the cover, ringed in the page colour */}
      <Avatar
        name={profile.name}
        src={profile.avatar}
        colorKey={profile.id}
        px={288}
        className="size-28 text-4xl ring-4 ring-[var(--background)] sm:size-32 sm:text-5xl"
      />
      <div className="mt-4 min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="display break-words text-5xl text-slate-900 sm:text-6xl dark:text-silver">{profile.name}</h1>
            {profile.role === "admin" && <span className="film-edge text-sm text-slate-500 dark:text-fog">admin</span>}
          </div>
          {profile.isSelf && (
            <button
              type="button"
              onClick={onEdit}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-100 dark:border-white/15 dark:text-silver dark:hover:bg-white/[0.06]",
                focusRing,
              )}
            >
              <PenLine aria-hidden className="size-4" />
              Edit profile
            </button>
          )}
        </div>
        {profile.bio && (
          <p className="mt-2 max-w-prose leading-relaxed text-slate-700 dark:text-slate-300">{profile.bio}</p>
        )}
        {/* The numbers, printed like the edge of a film */}
        <p className="film-edge mt-3 flex flex-wrap gap-x-2 text-sm text-slate-500 dark:text-fog">
          <span>{plural(stats.posts, "post", "posts")}</span>
          <span aria-hidden>·</span>
          <span>{plural(stats.photos, "photo", "photos")}</span>
          <span aria-hidden>·</span>
          <span>{plural(stats.likes, "like", "likes")}</span>
          {profile.joinedAt && (
            <>
              <span aria-hidden>·</span>
              <span>joined {monthYear(profile.joinedAt)}</span>
            </>
          )}
        </p>
        {profile.isSelf && profile.email && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500 dark:text-fog">
            <Mail aria-hidden className="size-4" />
            {profile.email}
            <span className="sr-only">(only you can see this)</span>
          </p>
        )}
      </div>
    </header>
  );
}

// Photos, Stories and Clips, with their counts. The open tab is kept in the
// address, so a reload or a shared link opens the same one.
function ProfileTabs({
  userId,
  stats,
  isSelf,
  name,
  pinsFull,
  onOpen,
  onTogglePin,
  coverId,
  onSetCover,
}: {
  userId: string;
  stats: Stats;
  isSelf: boolean;
  name: string;
  pinsFull: boolean;
  onOpen: (post: FeedPostData) => void;
  onTogglePin: (postId: string, pin: boolean, onDone?: (pinned: boolean) => void) => void;
  coverId: string | null;
  onSetCover: (cover: Cover | null) => void;
}) {
  const params = useSearchParams();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const counts: Record<ProfileTab, number> = { photos: stats.photoPosts, stories: stats.stories, clips: stats.clips };

  // Photos first; with none, the first tab that has posts
  const asked = params.get("tab") as ProfileTab | null;
  const fallback = TABS.find((t) => counts[t.tab] > 0)?.tab ?? "photos";
  const tab = asked && asked in counts ? asked : fallback;

  return (
    <section className="mt-10">
      <nav aria-label="Posts by kind" className="border-b border-slate-200 dark:border-white/[0.08]">
        <ul className="flex gap-6">
          {TABS.map((t) => {
            const active = t.tab === tab;
            return (
              <li key={t.tab} className="relative">
                <Link
                  href={`${pathname}?tab=${t.tab}`}
                  replace
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  onClick={(e) => {
                    if (active) e.preventDefault(); // already open
                  }}
                  className={cn(
                    "flex items-baseline gap-1.5 py-3 text-sm font-medium transition-colors",
                    active ? "text-slate-900 dark:text-silver" : "text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver",
                    focusRing,
                  )}
                >
                  {t.label}
                  <span className="film-edge text-xs text-slate-500 dark:text-fog">{count(counts[t.tab])}</span>
                </Link>
                {active && (
                  // The red mark slides from tab to tab
                  <motion.span
                    layoutId="profile-tab-mark"
                    transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-safelight"
                  />
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-6">
        {tab === "photos" && (
          <PhotosTab key={`photos:${userId}`} userId={userId} isSelf={isSelf} name={name} pinsFull={pinsFull} onOpen={onOpen} onTogglePin={onTogglePin} coverId={coverId} onSetCover={onSetCover} />
        )}
        {tab === "stories" && <StoriesTab key={`stories:${userId}`} userId={userId} isSelf={isSelf} name={name} />}
        {tab === "clips" && <ClipsTab key={`clips:${userId}`} userId={userId} isSelf={isSelf} name={name} />}
      </div>
    </section>
  );
}

// Loads the next page when the end of a tab comes into view
function useLoadMoreOnView(ready: boolean, loadMore: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ready || !ref.current) return;
    const observer = new IntersectionObserver((entries) => entries[0].isIntersecting && loadMore(), {
      rootMargin: "400px 0px",
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ready, loadMore]);
  return ref;
}

// The end of a tab: loading, an error to retry, an empty message or the end
function TabFooter({
  list,
  empty,
  children,
}: {
  list: ReturnType<typeof useProfilePosts>;
  empty: ReactNode;
  children?: ReactNode;
}) {
  const sentinel = useLoadMoreOnView(list.posts.length > 0 && list.hasMore && !list.loading && !list.error, list.loadMore);
  return (
    <div ref={sentinel} aria-live="polite" className="pt-6">
      {children}
      <ErrorNotice message={list.error}>
        <button type="button" onClick={list.retry} className="shrink-0 cursor-pointer font-bold underline">
          Try again
        </button>
      </ErrorNotice>
      {!list.loading && !list.error && !list.hasMore && list.posts.length === 0 && empty}
      {!list.loading && !list.error && !list.hasMore && list.posts.length > 12 && (
        <p className="film-edge border-t border-dashed border-slate-300 pt-6 text-center text-sm text-slate-500 dark:border-white/15 dark:text-fog">
          ▸ That&apos;s the end of the roll.
        </p>
      )}
    </div>
  );
}

function Empty({ isSelf, name, what, nudge }: { isSelf: boolean; name: string; what: string; nudge: string }) {
  return (
    <div className="py-12 text-center">
      <p className="display text-3xl text-slate-900 dark:text-silver">{isSelf ? `No ${what} yet.` : `${name} hasn't shared any ${what} yet.`}</p>
      {isSelf && (
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          {nudge}{" "}
          <Link href="/explore" className="underline underline-offset-4 hover:text-safelight">
            Go to Explore
          </Link>
        </p>
      )}
    </div>
  );
}

function PhotosTab({
  userId,
  isSelf,
  name,
  pinsFull,
  onOpen,
  onTogglePin,
  coverId,
  onSetCover,
}: {
  userId: string;
  isSelf: boolean;
  name: string;
  pinsFull: boolean;
  onOpen: (post: FeedPostData) => void;
  onTogglePin: (postId: string, pin: boolean, onDone?: (pinned: boolean) => void) => void;
  coverId: string | null;
  onSetCover: (cover: Cover | null) => void;
}) {
  const list = useProfilePosts(userId, "photos");
  const photos = list.posts.map((post) => {
    const images = getPostImages(post);
    const first = images[0];
    return {
      id: post._id,
      src: first ? cropped(first.url, 600, 600) : "",
      alt: first?.alt || post.title || "Photo",
      color: first?.color,
      title: post.title,
      count: images.length,
      pinned: !!post.pinnedAt,
      cover: post._id === coverId,
    };
  });

  return (
    <>
      {photos.length > 0 && (
        <PhotoGrid
          photos={photos}
          onOpen={(i) => onOpen(list.posts[i])}
          pinsFull={pinsFull}
          onTogglePin={
            isSelf
              ? (i) => {
                  const post = list.posts[i];
                  onTogglePin(post._id, !post.pinnedAt, (pinned) =>
                    list.update(post._id, { pinnedAt: pinned ? new Date().toISOString() : null }),
                  );
                }
              : undefined
          }
          onSetCover={
            isSelf
              ? (i) => {
                  const post = list.posts[i];
                  const first = getPostImages(post)[0];
                  if (post._id === coverId) onSetCover(null);
                  else if (first) onSetCover({ postId: post._id, url: first.url, color: first.color });
                }
              : undefined
          }
        />
      )}
      <TabFooter list={list} empty={<Empty isSelf={isSelf} name={name} what="photos" nudge="Share your first photos from Explore." />}>
        {list.loading && (
          <div role="status" aria-label="Loading photos" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {Array.from({ length: photos.length ? 3 : 6 }, (_, i) => (
              <div key={i} className="aspect-square rounded-[3px] bg-slate-200 motion-safe:animate-pulse dark:bg-white/[0.06]" />
            ))}
          </div>
        )}
      </TabFooter>
    </>
  );
}

function StoriesTab({ userId, isSelf, name }: { userId: string; isSelf: boolean; name: string }) {
  const list = useProfilePosts(userId, "stories");
  return (
    <>
      {list.posts.length > 0 && (
        <ul className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-white/[0.08] dark:border-white/[0.08]">
          {list.posts.map((post) => {
            const note = kindOf(post) === "note";
            const comments = post.commentCount ?? 0;
            return (
              <li key={post._id}>
                <Link
                  href={`/explore/${post._id}`}
                  className={cn("group block py-5 transition-colors hover:bg-slate-100/60 sm:px-3 dark:hover:bg-white/[0.03]", focusRing)}
                >
                  {post.title && (
                    <h3 className="display text-3xl text-slate-900 group-hover:text-safelight dark:text-silver">{post.title}</h3>
                  )}
                  {post.post && (
                    <p
                      className={cn(
                        "whitespace-pre-line break-words text-slate-700 dark:text-slate-300",
                        post.title ? "mt-1.5 line-clamp-2" : note ? "text-lg" : "line-clamp-3",
                      )}
                    >
                      {post.post}
                    </p>
                  )}
                  <p className="film-edge mt-2 flex gap-2 text-xs text-slate-500 dark:text-fog">
                    <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
                    <span aria-hidden>·</span>
                    <span>{plural(post.likes.length, "like", "likes")}</span>
                    <span aria-hidden>·</span>
                    <span>{plural(comments, "comment", "comments")}</span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <TabFooter list={list} empty={<Empty isSelf={isSelf} name={name} what="stories" nudge="Write one from Explore." />}>
        {list.loading && (
          <div role="status" aria-label="Loading stories" className="space-y-6">
            {[0, 1].map((i) => (
              <div key={i} className="space-y-2 motion-safe:animate-pulse">
                <div className="h-7 w-2/3 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
                <div className="h-4 w-full rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
              </div>
            ))}
          </div>
        )}
      </TabFooter>
    </>
  );
}

function ClipsTab({ userId, isSelf, name }: { userId: string; isSelf: boolean; name: string }) {
  const list = useProfilePosts(userId, "clips");
  return (
    <>
      {list.posts.length > 0 && (
        <ul className="grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {list.posts.map((post) => {
            const poster = post.videoUrl ? videoPoster(post.videoUrl) : undefined;
            const label = post.title || post.post?.slice(0, 80) || "A clip";
            return (
              <li key={post._id}>
                <Link href={`/explore/${post._id}`} className={cn("group block rounded-[3px]", focusRing)}>
                  <span className="relative block aspect-video overflow-hidden rounded-[3px] bg-black">
                    {poster && (
                      // eslint-disable-next-line @next/next/no-img-element -- a single still from Cloudinary
                      <img
                        src={poster}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                      />
                    )}
                    <span className="absolute inset-0 grid place-items-center">
                      <span className="grid size-12 place-items-center rounded-full bg-black/55 text-white transition-transform motion-safe:group-hover:scale-110">
                        <Play aria-hidden className="size-5 translate-x-px fill-current" />
                      </span>
                    </span>
                  </span>
                  <span className="mt-2 line-clamp-1 block text-sm font-medium text-slate-900 group-hover:text-safelight dark:text-silver">
                    {label}
                  </span>
                  <span className="film-edge block text-xs text-slate-500 dark:text-fog">{timeAgo(post.createdAt)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <TabFooter list={list} empty={<Empty isSelf={isSelf} name={name} what="clips" nudge="Post one from Explore." />}>
        {list.loading && (
          <div role="status" aria-label="Loading clips" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="aspect-video rounded-[3px] bg-slate-200 motion-safe:animate-pulse dark:bg-white/[0.06]" />
            ))}
          </div>
        )}
      </TabFooter>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-label="Loading the profile">
      <div className="h-32 sm:h-40" />
      <div className="mx-auto max-w-5xl px-4 motion-safe:animate-pulse">
        <div className="-mt-14 size-28 rounded-md bg-slate-200 sm:-mt-16 sm:size-32 dark:bg-white/[0.06]" />
        <div className="mt-4 space-y-3">
          <div className="h-12 w-64 rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
          <div className="h-4 w-80 max-w-full rounded-sm bg-slate-200 dark:bg-white/[0.06]" />
        </div>
      </div>
      <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-3 px-4 motion-safe:animate-pulse lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="aspect-square rounded-[3px] bg-slate-200 dark:bg-white/[0.06]" />
        ))}
      </div>
    </div>
  );
}
