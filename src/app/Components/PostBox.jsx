"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Loader2, PenLine, X } from "lucide-react";
import { useFeedProvider } from "../Providers/FeedProvider";
import apiRequest from "../../../lib/apiRequest";
import parseExif from "../../../lib/exif";
import {
  IMAGES_MAX,
  IMAGE_BYTES_MAX,
  POST_MAX,
  TAGS_MAX,
  TAG_MAX,
  TITLE_MAX,
  VIDEO_BYTES_MAX,
  cleanTags,
} from "../../../lib/limits";
import ErrorNotice from "./ErrorNotice";
import { cn } from "@/lib/utils";

const MB = 1024 * 1024;
const PARALLEL_UPLOADS = 3;

// "street, Film #night" -> ["street", "film", "night"]
const splitTags = (text) => text.split(/[\s,]+/).filter(Boolean);

// Asks our server for signed upload parameters (photos and videos differ)
const getSignature = (kind) =>
  apiRequest(
    "/api/uploads/sign",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    },
    `The ${kind === "image" ? "photo" : "video"} upload couldn't start, so nothing was posted.`
  );

// Uploads one file straight to Cloudinary. Throws if it fails.
async function uploadFile(file, kind, signed) {
  const formData = new FormData();
  formData.append("file", file);
  for (const [key, value] of Object.entries(signed.params)) {
    formData.append(key, value);
  }
  const what = kind === "image" ? `"${file.name}"` : "The video";
  const failed = `${what} couldn't be uploaded, so nothing was posted.`;

  let res, data;
  try {
    res = await fetch(signed.uploadUrl, { method: "POST", body: formData });
    data = await res.json();
  } catch {
    throw new Error(`${failed} Check your connection and try again.`);
  }
  if (!res.ok || !data.public_id) {
    throw new Error(data?.error?.message ? `${failed} ${data.error.message}` : failed);
  }

  // What our server needs to check the upload and save the file
  const upload = {
    publicId: data.public_id,
    version: data.version,
    format: data.format,
    signature: data.signature,
  };
  if (kind === "video") return upload;
  return {
    ...upload,
    width: data.width,
    height: data.height,
    color: data.colors?.[0]?.[0], // most common colour comes first
    exif: parseExif(data.image_metadata) || undefined,
  };
}

let nextPhotoId = 0;

// The three kinds of post. A post holds photos or a clip, never both; a
// story is text with an optional title.
const MODES = [
  { mode: "photos", label: "Photos", icon: ImageIcon },
  { mode: "clip", label: "Clip", icon: Film },
  { mode: "story", label: "Story", icon: PenLine },
];
const labelOf = (mode) => MODES.find((m) => m.mode === mode).label;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";
const field =
  "w-full border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-500 focus:border-safelight focus:outline-none dark:border-white/15 dark:bg-umber dark:text-silver dark:placeholder:text-fog";

// Photos · Clip · Story. Picking one chooses what the post is.
function ModePill({ value, onPick, compact = false }) {
  return (
    <div
      role="group"
      aria-label="What are you sharing?"
      className="inline-flex shrink-0 rounded-full border border-slate-300 p-0.5 dark:border-white/15"
    >
      {MODES.map(({ mode, label, icon: Icon }) => {
        const on = value === mode;
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(mode)}
            className={cn(
              "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              focusRing,
              on
                ? "bg-safelight text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver"
            )}
          >
            <Icon aria-hidden className="size-4" />
            <span className={compact ? "sr-only sm:not-sr-only" : undefined}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// The composer at the top of Explore. Closed it is one row; it opens in
// place when someone starts writing or picks Photos, Clip or Story.
// onPosted runs after a successful post.
/** @param {{ onPosted?: () => void }} props */
export default function PostBox({ onPosted }) {
  const { data: session } = useSession();
  const { triggerRefreseh } = useFeedProvider();
  const nextRouter = useRouter();

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState("story");
  // A question waiting for an answer: { message, confirm, action, onYes }
  const [pending, setPending] = useState(null);

  const [post, setPost] = useState("");
  const [title, setTitle] = useState("");
  const [tagText, setTagText] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // { id, file, preview } in display order; the first one is the cover
  const [photos, setPhotos] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total }

  // Files already uploaded in a failed attempt, so a retry skips them
  const uploaded = useRef(new Map());

  const boxRef = useRef(null);
  const textRef = useRef(null);
  const photoInput = useRef(null);
  const videoInput = useRef(null);
  const photoInputId = useId();
  const videoInputId = useId();
  // Bumped to move focus to the text once the composer has rendered open
  const [focusText, setFocusText] = useState(0);

  useEffect(() => {
    if (focusText) textRef.current?.focus();
  }, [focusText]);

  // Free the preview URLs when the composer goes away
  const previewsRef = useRef([]);
  previewsRef.current = [...photos.map((p) => p.preview), videoPreview];
  useEffect(
    () => () => previewsRef.current.forEach((url) => url && URL.revokeObjectURL(url)),
    []
  );

  const uploading = uploadProgress !== null;
  const hasDraft = !!(post.trim() || title.trim() || tagText.trim() || photos.length || videoFile);
  const canPost =
    mode === "photos" ? photos.length > 0 : mode === "clip" ? !!videoFile : !!post.trim();

  const clearVideo = () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(null);
    setVideoPreview(null);
  };

  const clearPhotos = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.preview));
    setPhotos([]);
  };

  const reset = () => {
    setPost("");
    setTitle("");
    setTagText("");
    clearPhotos();
    clearVideo();
    uploaded.current.clear();
    setErrorMessage("");
    setPending(null);
    setMode("story");
    setOpen(false);
  };

  // The file pickers open inside the click itself: Safari ignores one opened later
  const openPicker = (m) => {
    if (m === "photos") photoInput.current?.click();
    if (m === "clip") videoInput.current?.click();
  };

  const switchTo = (next) => {
    if (mode === "photos" && next !== "photos") clearPhotos();
    if (mode === "clip" && next !== "clip") clearVideo();
    setMode(next);
    setPending(null);
    setErrorMessage("");
    if (next === "story") setFocusText((n) => n + 1);
    else openPicker(next);
  };

  const pick = (next) => {
    setOpen(true);
    if (next === mode) {
      if (next === "story") setFocusText((n) => n + 1);
      else openPicker(next);
      return;
    }
    // Ask before dropping files the person already chose
    const losing =
      mode === "photos" && photos.length
        ? photos.length === 1
          ? "your photo"
          : `your ${photos.length} photos`
        : mode === "clip" && videoFile
          ? "your clip"
          : null;
    if (losing) {
      setPending({
        message: `Switching to ${labelOf(next)} removes ${losing}.`,
        yes: `Switch to ${labelOf(next)}`,
        no: mode === "photos" ? "Keep the photos" : "Keep the clip",
        onYes: () => switchTo(next),
      });
      return;
    }
    switchTo(next);
  };

  const cancel = () => {
    if (!hasDraft) return reset();
    setPending({
      message: "Throw away this draft?",
      yes: "Throw it away",
      no: "Keep writing",
      onYes: reset,
    });
  };

  // Tapping away from an empty composer closes it. Not when the window
  // itself lost focus, which is what a file picker opening looks like.
  const onBlur = () => {
    setTimeout(() => {
      if (!document.hasFocus() || boxRef.current?.contains(document.activeElement)) return;
      if (!hasDraft && !loading) setOpen(false);
    }, 0);
  };

  const handlePhotosChange = (e) => {
    const files = [...e.target.files];
    e.target.value = ""; // so the same files can be picked again
    if (files.length === 0) return;

    const problems = [];
    const accepted = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        problems.push(`"${file.name}" isn't a photo.`);
        return false;
      }
      if (file.size > IMAGE_BYTES_MAX) {
        problems.push(`"${file.name}" is over ${IMAGE_BYTES_MAX / MB} MB.`);
        return false;
      }
      return true;
    });

    const room = IMAGES_MAX - photos.length;
    if (accepted.length > room) {
      problems.push(`A post can have at most ${IMAGES_MAX} photos, so only the first ${Math.max(room, 0)} were added.`);
    }
    const added = accepted.slice(0, Math.max(room, 0)).map((file) => ({
      id: nextPhotoId++,
      file,
      preview: URL.createObjectURL(file),
    }));

    setErrorMessage(problems.join(" "));
    if (added.length) setPhotos((prev) => [...prev, ...added]);
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // so the same file can be picked again
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      return setErrorMessage("Please choose a video file.");
    }
    if (file.size > VIDEO_BYTES_MAX) {
      return setErrorMessage(`The clip is too large. The limit is ${VIDEO_BYTES_MAX / MB} MB.`);
    }

    setErrorMessage("");
    clearVideo();
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const removePhoto = (id) => {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.id === id);
      if (gone) URL.revokeObjectURL(gone.preview);
      return prev.filter((p) => p.id !== id);
    });
  };

  const movePhoto = (index, step) => {
    setPhotos((prev) => {
      const target = index + step;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // Uploads any photos not uploaded yet, a few at a time, in display order
  const uploadPhotos = async () => {
    const pendingPhotos = photos.filter((p) => !uploaded.current.has(p.file));
    if (pendingPhotos.length) {
      const signed = await getSignature("image");
      let done = photos.length - pendingPhotos.length;
      setUploadProgress({ done, total: photos.length });

      // After the first failure no new uploads start, but the ones already
      // running are allowed to finish before the error is shown. Then nothing
      // keeps updating the progress afterwards, and a retry reuses every
      // photo that did upload instead of sending it again.
      const queue = [...pendingPhotos];
      let failure = null;
      const worker = async () => {
        while (queue.length && !failure) {
          const photo = queue.shift();
          try {
            uploaded.current.set(photo.file, await uploadFile(photo.file, "image", signed));
            if (!failure) setUploadProgress({ done: ++done, total: photos.length });
          } catch (e) {
            failure ??= e;
          }
        }
      };
      await Promise.all(Array.from({ length: PARALLEL_UPLOADS }, worker));
      if (failure) throw failure;
    }
    return photos.map((p) => uploaded.current.get(p.file));
  };

  const uploadVideo = async () => {
    if (!uploaded.current.has(videoFile)) {
      setUploadProgress({ done: 0, total: 1 });
      const signed = await getSignature("video");
      uploaded.current.set(videoFile, await uploadFile(videoFile, "video", signed));
    }
    return uploaded.current.get(videoFile);
  };

  const handlePost = async () => {
    if (!canPost || loading) return;

    const tags = cleanTags(splitTags(tagText));
    if (!tags) {
      return setErrorMessage(`Use at most ${TAGS_MAX} tags of up to ${TAG_MAX} characters each.`);
    }

    try {
      setLoading(true);
      setErrorMessage("");
      setPending(null);

      const images = mode === "photos" ? await uploadPhotos() : [];
      const video = mode === "clip" ? await uploadVideo() : null;
      setUploadProgress(null);

      await apiRequest(
        "/api/posts",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ post, title: title.trim(), images, video, tags }),
        },
        "Your post couldn't be published."
      );

      reset();
      nextRouter.refresh();
      triggerRefreseh();
      onPosted?.();
    } catch (err) {
      console.error(err.message);
      setErrorMessage(err.message); // text and files are kept for a retry
    } finally {
      setUploadProgress(null);
      setLoading(false);
    }
  };

  const first = session?.user?.name?.split(" ")[0];
  const prompt = first ? `Share a moment, ${first}` : "Share a moment";
  const smallButton = cn(
    "grid size-7 place-items-center bg-black/70 text-white hover:bg-safelight disabled:opacity-30 disabled:hover:bg-black/70",
    focusRing
  );

  return (
    <div
      ref={boxRef}
      onBlur={onBlur}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open && !hasDraft && !loading) setOpen(false);
      }}
      className="border border-slate-300 bg-white dark:border-white/12 dark:bg-tray"
    >
      {/* Always here, so a pill press can open them inside the click */}
      <input
        ref={photoInput}
        id={photoInputId}
        type="file"
        accept="image/*"
        multiple
        onChange={handlePhotosChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        disabled={loading || photos.length >= IMAGES_MAX}
      />
      <input
        ref={videoInput}
        id={videoInputId}
        type="file"
        accept="video/*"
        onChange={handleVideoChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        disabled={loading}
      />

      {!open ? (
        <div className="flex items-center gap-2 py-1.5 pr-2 pl-1">
          <button
            type="button"
            onClick={() => pick("story")}
            className={cn(
              "min-w-0 flex-1 px-3 py-2 text-left text-slate-500 hover:text-slate-900 dark:text-fog dark:hover:text-silver",
              focusRing
            )}
          >
            <span className="block truncate">{prompt}</span>
          </button>
          <ModePill value={null} onPick={pick} compact />
        </div>
      ) : (
        <section aria-label="Share a moment" className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ModePill value={mode} onPick={pick} />
            <p className="film-edge text-xs text-slate-500 dark:text-fog">
              {mode === "photos" && `${photos.length}/${IMAGES_MAX} photos`}
              {mode === "clip" && `One clip, up to ${VIDEO_BYTES_MAX / MB} MB`}
              {mode === "story" && "Text, with a title if you like"}
            </p>
          </div>

          {pending && (
            <div
              role="alert"
              className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-l-2 border-safelight bg-slate-100 px-4 py-3 text-sm dark:bg-white/[0.05]"
            >
              <span className="text-slate-800 dark:text-silver">{pending.message}</span>
              <span className="ml-auto flex gap-3">
                <button
                  type="button"
                  onClick={pending.onYes}
                  className={cn("font-semibold text-safelight underline underline-offset-4", focusRing)}
                >
                  {pending.yes}
                </button>
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  className={cn("text-slate-600 hover:text-slate-900 dark:text-fog dark:hover:text-silver", focusRing)}
                >
                  {pending.no}
                </button>
              </span>
            </div>
          )}

          {/* PHOTOS */}
          {mode === "photos" && (
            <div className="mt-4">
              {photos.length === 0 ? (
                <label
                  htmlFor={photoInputId}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-slate-400 px-4 py-10 text-center text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
                >
                  <ImageIcon aria-hidden className="size-6" />
                  <span>Choose up to {IMAGES_MAX} photos</span>
                  <span className="text-xs">The first one is the cover. Camera details are read from the files.</span>
                </label>
              ) : (
                <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-5" aria-label="Chosen photos">
                  {photos.map((photo, index) => (
                    <li key={photo.id} className="group relative aspect-square bg-slate-200 dark:bg-umber">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                      <img
                        src={photo.preview}
                        alt={`Photo ${index + 1}: ${photo.file.name}`}
                        className="h-full w-full object-cover"
                      />
                      {index === 0 && photos.length > 1 && (
                        <span className="film-edge absolute bottom-1 left-1 bg-black/70 px-1.5 py-0.5 text-[11px] text-white">
                          cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removePhoto(photo.id)}
                        className={cn(smallButton, "absolute top-1 right-1")}
                        aria-label={`Remove photo ${index + 1}`}
                        disabled={loading}
                      >
                        <X aria-hidden className="size-4" />
                      </button>
                      {photos.length > 1 && (
                        <div className="absolute right-1 bottom-1 flex gap-1 sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => movePhoto(index, -1)}
                            className={smallButton}
                            aria-label={`Move photo ${index + 1} earlier`}
                            disabled={index === 0 || loading}
                          >
                            <ChevronLeft aria-hidden className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => movePhoto(index, 1)}
                            className={smallButton}
                            aria-label={`Move photo ${index + 1} later`}
                            disabled={index === photos.length - 1 || loading}
                          >
                            <ChevronRight aria-hidden className="size-4" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                  {photos.length < IMAGES_MAX && (
                    <li className="aspect-square">
                      <label
                        htmlFor={photoInputId}
                        className="flex h-full cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-slate-400 text-sm text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
                      >
                        <ImageIcon aria-hidden className="size-5" />
                        Add more
                      </label>
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}

          {/* CLIP */}
          {mode === "clip" && (
            <div className="mt-4">
              {!videoPreview ? (
                <label
                  htmlFor={videoInputId}
                  className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-slate-400 px-4 py-10 text-center text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
                >
                  <Film aria-hidden className="size-6" />
                  <span>Choose a clip</span>
                  <span className="text-xs">One video, up to {VIDEO_BYTES_MAX / MB} MB.</span>
                </label>
              ) : (
                <div className="flex flex-wrap items-end gap-3">
                  <video src={videoPreview} controls muted className="aspect-video w-full max-w-sm bg-black object-contain" />
                  <div className="flex gap-4 text-sm">
                    <label
                      htmlFor={videoInputId}
                      className="cursor-pointer text-slate-600 underline underline-offset-4 hover:text-slate-900 dark:text-fog dark:hover:text-silver"
                    >
                      Change clip
                    </label>
                    <button
                      type="button"
                      onClick={clearVideo}
                      disabled={loading}
                      className={cn("text-slate-600 underline underline-offset-4 hover:text-slate-900 dark:text-fog dark:hover:text-silver", focusRing)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TITLE, TEXT, TAGS */}
          <div className="mt-4 space-y-3">
            <div className="relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={mode === "story" ? "Give it a title" : "Title (optional)"}
                aria-label="Title"
                maxLength={TITLE_MAX}
                className={cn(field, "pr-16", mode === "story" && "text-lg font-semibold")}
              />
              {title.length > 0 && (
                <span className="film-edge absolute top-1/2 right-3 -translate-y-1/2 text-xs text-slate-500 dark:text-fog">
                  {title.length}/{TITLE_MAX}
                </span>
              )}
            </div>
            <div className="relative">
              <textarea
                ref={textRef}
                value={post}
                onChange={(e) => setPost(e.target.value)}
                placeholder={mode === "story" ? "What happened? Tell it your way." : "What happened here?"}
                aria-label={mode === "story" ? "Your story" : "Caption"}
                rows={mode === "story" ? 6 : 3}
                maxLength={POST_MAX}
                className={cn(field, "block resize-y pb-7 leading-relaxed")}
              />
              <span className="film-edge pointer-events-none absolute right-3 bottom-2 text-xs text-slate-500 dark:text-fog">
                {post.length}/{POST_MAX}
              </span>
            </div>
            <div>
              <input
                type="text"
                value={tagText}
                onChange={(e) => setTagText(e.target.value)}
                placeholder="Tags: street, film, night"
                aria-label="Tags, separated by commas or spaces"
                className={cn(field, "text-sm")}
              />
            </div>
          </div>

          <ErrorNotice message={errorMessage} className="mt-3" />

          <div className="mt-4 flex items-center justify-end gap-4">
            <button
              type="button"
              onClick={cancel}
              disabled={loading}
              className={cn("px-2 py-2 text-sm text-slate-600 hover:text-slate-900 disabled:opacity-50 dark:text-fog dark:hover:text-silver", focusRing)}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePost}
              disabled={!canPost || loading}
              className={cn(
                "flex items-center gap-2 rounded-md bg-safelight px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-50 disabled:hover:bg-safelight",
                focusRing
              )}
            >
              {uploading
                ? uploadProgress.total > 1
                  ? `Uploading ${uploadProgress.done}/${uploadProgress.total}`
                  : "Uploading…"
                : loading
                  ? "Posting…"
                  : "Post"}
              {loading && <Loader2 aria-hidden className="size-4 animate-spin" />}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
