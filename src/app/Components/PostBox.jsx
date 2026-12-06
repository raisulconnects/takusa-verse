"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon, Loader2, PenLine, Plus, X } from "lucide-react";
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
  { mode: "story", label: "Story", icon: PenLine },
  { mode: "photos", label: "Photos", icon: ImageIcon },
  { mode: "clip", label: "Clip", icon: Film },
];
const labelOf = (mode) => MODES.find((m) => m.mode === mode).label;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safelight";
const field =
  "w-full rounded-md border border-[#dcd2c2] bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-500 focus:border-safelight focus:outline-none dark:border-white/20 dark:bg-umber dark:text-silver dark:placeholder:text-fog";

// "+ Title" and "+ Tags", and the small × that hides those fields again
const extraButton =
  "flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-fog dark:hover:bg-white/[0.06] dark:hover:text-silver";
const removeButton =
  "grid size-7 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-fog dark:hover:bg-white/[0.06] dark:hover:text-silver";

// Story · Photos · Clip. Picking one chooses what the post is.
function ModePill({ value, onPick }) {
  return (
    <div
      role="group"
      aria-label="What are you sharing?"
      className="inline-flex shrink-0 rounded-full border border-slate-300 p-0.5 dark:border-white/20"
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
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// The composer at the top of Explore, always open. The pill chooses what
// the post is; files are chosen from the drop area, never opened for you.
// onPosted runs after a successful post.
/** @param {{ onPosted?: () => void }} props */
export default function PostBox({ onPosted }) {
  const { data: session } = useSession();
  const { triggerRefreseh } = useFeedProvider();
  const nextRouter = useRouter();

  const [mode, setMode] = useState("story");
  // A question waiting for an answer: { message, confirm, action, onYes }
  const [pending, setPending] = useState(null);

  const [post, setPost] = useState("");
  const [title, setTitle] = useState("");
  // The title and tags are hidden until asked for with "+ Title" / "+ Tags"
  const [showTitle, setShowTitle] = useState(false);
  const [showTags, setShowTags] = useState(false);
  const [tags, setTags] = useState([]); // chips, already cleaned
  const [tagText, setTagText] = useState(""); // the tag being typed
  const [tagError, setTagError] = useState("");
  const titleRef = useRef(null);
  const tagRef = useRef(null);
  // Which field to put the cursor in once it has appeared
  const [focusField, setFocusField] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // { id, file, preview } in display order; the first one is the cover
  const [photos, setPhotos] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total }

  // Files already uploaded in a failed attempt, so a retry skips them
  const uploaded = useRef(new Map());

  const photoInputId = useId();
  const videoInputId = useId();

  // Free the preview URLs when the composer goes away
  const previewsRef = useRef([]);
  previewsRef.current = [...photos.map((p) => p.preview), videoPreview];
  useEffect(
    () => () => previewsRef.current.forEach((url) => url && URL.revokeObjectURL(url)),
    []
  );

  useEffect(() => {
    if (focusField === "title") titleRef.current?.focus();
    if (focusField === "tags") tagRef.current?.focus();
  }, [focusField]);

  const openTitle = () => {
    setShowTitle(true);
    setFocusField("title");
  };
  const closeTitle = () => {
    setTitle("");
    setShowTitle(false);
    setFocusField(null);
  };
  const openTags = () => {
    setShowTags(true);
    setFocusField("tags");
  };
  const closeTags = () => {
    setTags([]);
    setTagText("");
    setTagError("");
    setShowTags(false);
    setFocusField(null);
  };

  // Turns what was typed into chips: "#Street, film" -> street, film.
  // Returns the full list, or null if a tag is too long or there are too many.
  const commitTags = (text = tagText) => {
    const words = splitTags(text).map((t) => t.replace(/^#+/, "").toLowerCase()).filter(Boolean);
    if (!words.length) {
      setTagText("");
      return tags;
    }
    const next = [...tags];
    for (const word of words) {
      if (word.length > TAG_MAX) {
        setTagError(`A tag can be at most ${TAG_MAX} characters.`);
        setTags(next);
        setTagText(words.slice(words.indexOf(word)).join(" "));
        return null;
      }
      if (next.includes(word)) continue;
      if (next.length >= TAGS_MAX) {
        setTagError(`A post can have at most ${TAGS_MAX} tags.`);
        setTags(next);
        setTagText("");
        return null;
      }
      next.push(word);
    }
    setTags(next);
    setTagText("");
    setTagError("");
    return next;
  };

  const onTagKeyDown = (e) => {
    // An input method (Japanese, Bangla and so on) uses Enter and Space to
    // pick its text: leave them to it until the text is done
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" || e.key === "," || e.key === " ") {
      e.preventDefault();
      commitTags();
    } else if (e.key === "Backspace" && !tagText && tags.length) {
      setTags((prev) => prev.slice(0, -1));
      setTagError("");
    }
  };

  const uploading = uploadProgress !== null;
  const hasDraft = !!(
    post.trim() ||
    title.trim() ||
    tagText.trim() ||
    tags.length ||
    photos.length ||
    videoFile
  );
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
    setShowTitle(false);
    setTags([]);
    setTagText("");
    setTagError("");
    setShowTags(false);
    setFocusField(null);
    clearPhotos();
    clearVideo();
    uploaded.current.clear();
    setErrorMessage("");
    setPending(null);
    setMode("story");
  };

  const switchTo = (next) => {
    if (mode === "photos" && next !== "photos") clearPhotos();
    if (mode === "clip" && next !== "clip") clearVideo();
    setMode(next);
    setPending(null);
    setErrorMessage("");
  };

  const pick = (next) => {
    if (next === mode) return;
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

    // A tag still being typed counts too
    const chips = showTags ? commitTags() : [];
    if (chips === null) return; // the tag box already says what's wrong
    const cleaned = cleanTags(chips);
    if (!cleaned) {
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
          body: JSON.stringify({
            post,
            title: showTitle ? title.trim() : "",
            images,
            video,
            tags: cleaned,
          }),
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
  const smallButton = cn(
    "grid size-7 place-items-center rounded-md bg-black/70 text-white hover:bg-safelight disabled:opacity-30 disabled:hover:bg-black/70",
    focusRing
  );

  return (
    <section
      aria-label="Share a moment"
      className="rounded-lg border border-[#e4dbcd] bg-[#fdfbf7] p-4 sm:p-5 dark:border-white/20 dark:bg-tray"
    >
      {/* While a post is being sent nothing in it can change: switching
          mode or typing then would be lost when the composer clears */}
      <fieldset disabled={loading} className="m-0 min-w-0 border-0 p-0">
      <input
        id={photoInputId}
        type="file"
        accept="image/*"
        multiple
        onChange={handlePhotosChange}
        className="sr-only"
        disabled={loading || photos.length >= IMAGES_MAX}
      />
      <input
        id={videoInputId}
        type="file"
        accept="video/*"
        onChange={handleVideoChange}
        className="sr-only"
        disabled={loading}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ModePill value={mode} onPick={pick} />
        <p className="film-edge text-xs text-slate-500 dark:text-fog">
          {mode === "photos" && `${photos.length}/${IMAGES_MAX} photos`}
          {mode === "clip" && `One clip, up to ${VIDEO_BYTES_MAX / MB} MB`}
          {mode === "story" && (first ? `Share a moment, ${first}` : "Share a moment")}
        </p>
      </div>

      {pending && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border-l-2 border-safelight bg-slate-100 px-4 py-3 text-sm dark:bg-white/[0.05]"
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
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-400 px-4 py-10 text-center text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
            >
              <ImageIcon aria-hidden className="size-6" />
              <span>Choose up to {IMAGES_MAX} photos</span>
              <span className="text-xs">The first one is the cover. Camera details are read from the files.</span>
            </label>
          ) : (
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-5" aria-label="Chosen photos">
              {photos.map((photo, index) => (
                <li key={photo.id} className="group relative aspect-square overflow-hidden rounded-md bg-slate-200 dark:bg-umber">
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
                    className="flex h-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-slate-400 text-sm text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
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
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-slate-400 px-4 py-10 text-center text-slate-600 hover:border-safelight hover:text-slate-900 dark:border-white/20 dark:text-fog dark:hover:text-silver"
            >
              <Film aria-hidden className="size-6" />
              <span>Choose a clip</span>
              <span className="text-xs">One video, up to {VIDEO_BYTES_MAX / MB} MB.</span>
            </label>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <video src={videoPreview} controls muted className="aspect-video w-full max-w-sm rounded-md bg-black object-contain" />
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
        {showTitle && (
          <div className="relative">
            <input
              ref={titleRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Give it a title"
              aria-label="Title"
              maxLength={TITLE_MAX}
              className={cn(field, "pr-24 text-lg font-semibold")}
            />
            <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-2">
              {title.length > 0 && (
                <span className="film-edge text-xs text-slate-500 dark:text-fog">
                  {title.length}/{TITLE_MAX}
                </span>
              )}
              <button
                type="button"
                onClick={closeTitle}
                aria-label="Remove the title"
                className={cn(removeButton, focusRing)}
              >
                <X aria-hidden className="size-4" />
              </button>
            </span>
          </div>
        )}

        <div className="relative">
          <textarea
            value={post}
            onChange={(e) => setPost(e.target.value)}
            placeholder={mode === "story" ? "What happened? Tell it your way." : "What happened here?"}
            aria-label={mode === "story" ? "Your story" : "Caption"}
            rows={mode === "story" ? 3 : 2}
            maxLength={POST_MAX}
            className={cn(field, "block resize-y pb-7 leading-relaxed")}
          />
          {post.length > 0 && (
            <span className="film-edge pointer-events-none absolute right-3 bottom-2 text-xs text-slate-500 dark:text-fog">
              {post.length}/{POST_MAX}
            </span>
          )}
        </div>

        {showTags && (
          <div>
            {/* Chips plus a box for the next one; clicking anywhere types */}
            <div
              onClick={() => tagRef.current?.focus()}
              className={cn(
                field,
                "flex cursor-text flex-wrap items-center gap-1.5 py-2 pr-2 focus-within:border-safelight"
              )}
            >
              <ul className="contents" aria-label="Tags">
                {tags.map((tag) => (
                  <li
                    key={tag}
                    className="film-edge flex items-center gap-1 rounded-md bg-slate-200 py-0.5 pr-1 pl-2 text-sm text-slate-800 dark:bg-white/10 dark:text-silver"
                  >
                    #{tag}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setTags((prev) => prev.filter((t) => t !== tag));
                        setTagError("");
                      }}
                      aria-label={`Remove the tag ${tag}`}
                      className={cn("grid size-5 place-items-center rounded-sm hover:bg-black/10 dark:hover:bg-white/10", focusRing)}
                    >
                      <X aria-hidden className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <input
                ref={tagRef}
                type="text"
                value={tagText}
                onChange={(e) => {
                  // A pasted "street, film" becomes chips straight away
                  if (!e.nativeEvent.isComposing && /[\s,]/.test(e.target.value)) commitTags(e.target.value);
                  else setTagText(e.target.value);
                }}
                onKeyDown={onTagKeyDown}
                onBlur={() => commitTags()}
                placeholder={tags.length ? "Add another" : "Add a tag, then press Enter"}
                aria-label="Add a tag"
                aria-describedby={tagError ? "tag-error" : undefined}
                disabled={tags.length >= TAGS_MAX}
                className="min-w-[8rem] flex-1 bg-transparent py-0.5 text-sm outline-none placeholder:text-slate-500 disabled:hidden dark:placeholder:text-fog"
              />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  closeTags();
                }}
                aria-label="Remove all tags"
                className={cn(removeButton, "ml-auto", focusRing)}
              >
                <X aria-hidden className="size-4" />
              </button>
            </div>
            <p
              id="tag-error"
              className={cn(
                "mt-1 text-xs",
                tagError ? "text-safelight" : "text-slate-500 dark:text-fog"
              )}
            >
              {tagError || `${tags.length}/${TAGS_MAX} tags. Enter, comma or space adds one.`}
            </p>
          </div>
        )}
      </div>

      <ErrorNotice message={errorMessage} className="mt-3" />

      <div className="mt-4 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        {/* Extras, shown only while their field is hidden */}
        <div className="mr-auto flex gap-1">
          {!showTitle && (
            <button type="button" onClick={openTitle} className={cn(extraButton, focusRing)}>
              <Plus aria-hidden className="size-4" />
              Title
            </button>
          )}
          {!showTags && (
            <button type="button" onClick={openTags} className={cn(extraButton, focusRing)}>
              <Plus aria-hidden className="size-4" />
              Tags
            </button>
          )}
        </div>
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
      </fieldset>
    </section>
  );
}
