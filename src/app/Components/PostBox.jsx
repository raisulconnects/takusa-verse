"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Loader2,
  X,
  Image as ImageIcon,
  Video,
  Type,
  Send,
  Sparkles,
  Hash,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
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

// start: what to do as the composer opens ("story" shows the title, "write"
// goes to the text; for "photos" and "clip" the share bar opens the file
// picker itself, inside the click). It happens each time startKey changes.
// onPosted runs after a successful post.
export default function PostBox({ start = "write", startKey = 0, onPosted, className }) {
  const [post, setPost] = useState("");
  const [title, setTitle] = useState("");
  const [showTitle, setShowTitle] = useState(false);
  const [tagText, setTagText] = useState("");
  const [showTags, setShowTags] = useState(false);
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);
  const { triggerRefreseh } = useFeedProvider();

  // { id, file, preview } in display order; the first one is the cover
  const [photos, setPhotos] = useState([]);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total }

  // Files already uploaded in a failed attempt, so a retry skips them
  const uploaded = useRef(new Map());

  const [errorMessage, setErrorMessage] = useState("");

  const nextRouter = useRouter();
  const textRef = useRef(null);

  useEffect(() => {
    if (!startKey || start === "photos" || start === "clip") return;
    if (start === "story") setShowTitle(true);
    textRef.current?.focus();
  }, [start, startKey]);

  // Free the preview URLs when the composer goes away
  const previewsRef = useRef([]);
  previewsRef.current = [...photos.map((p) => p.preview), videoPreview];
  useEffect(
    () => () => previewsRef.current.forEach((url) => url && URL.revokeObjectURL(url)),
    []
  );

  const hasContent = post.trim() || photos.length > 0 || videoFile;
  const uploading = uploadProgress !== null;

  const clearVideo = () => {
    if (videoPreview) URL.revokeObjectURL(videoPreview);
    setVideoFile(null);
    setVideoPreview(null);
  };

  const clearPhotos = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.preview));
    setPhotos([]);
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
    if (added.length) {
      setPhotos((prev) => [...prev, ...added]);
      clearVideo(); // a post has photos or a video, not both
    }
  };

  const handleVideoChange = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // so the same file can be picked again
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      return setErrorMessage("Please choose a video file.");
    }
    if (file.size > VIDEO_BYTES_MAX) {
      return setErrorMessage(`The video is too large. The limit is ${VIDEO_BYTES_MAX / MB} MB.`);
    }

    setErrorMessage("");
    clearVideo();
    clearPhotos(); // a post has photos or a video, not both
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    clearPhotos();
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
    const pending = photos.filter((p) => !uploaded.current.has(p.file));
    if (pending.length) {
      const signed = await getSignature("image");
      let done = photos.length - pending.length;
      setUploadProgress({ done, total: photos.length });

      // After the first failure no new uploads start, but the ones already
      // running are allowed to finish before the error is shown. Then nothing
      // keeps updating the progress afterwards, and a retry reuses every
      // photo that did upload instead of sending it again.
      const queue = [...pending];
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
    if (!hasContent) return;

    const tags = cleanTags(showTags ? splitTags(tagText) : []);
    if (!tags) {
      return setErrorMessage(`Use at most ${TAGS_MAX} tags of up to ${TAG_MAX} characters each.`);
    }

    try {
      setLoading(true);
      setErrorMessage("");

      const images = photos.length ? await uploadPhotos() : [];
      const video = videoFile ? await uploadVideo() : null;
      setUploadProgress(null);

      await apiRequest(
        "/api/posts",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            post,
            title: showTitle ? title : "",
            images,
            video,
            tags,
          }),
        },
        "Your post couldn't be published."
      );

      setPost("");
      setTitle("");
      setTagText("");
      clearPhotos();
      clearVideo();
      uploaded.current.clear();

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

  const userName = session?.user?.name || "User";
  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const toolButton =
    "flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-all cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-rose-500 border border-transparent hover:border-rose-200 dark:hover:border-slate-700";
  const toggleButton = (on) =>
    `flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
      on
        ? "bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
        : "text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800"
    }`;
  const smallIconButton =
    "p-1 bg-slate-900/85 text-white rounded-full hover:bg-rose-600 transition-colors shadow-md cursor-pointer disabled:opacity-30 disabled:hover:bg-slate-900/85 disabled:cursor-default";

  return (
    <div className={className ?? "bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-md shadow-slate-900/5 max-w-2xl mx-auto my-6 transition-all"}>
      {/* User Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-500 via-pink-500 to-amber-400 flex items-center justify-center text-white text-sm font-extrabold shadow-sm shadow-rose-500/20">
          {userInitials}
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{userName}</h3>
          <p className="text-xs font-semibold text-rose-500 dark:text-rose-400 flex items-center gap-1">
            <Sparkles className="w-3 h-3 fill-current" />
            Photos, a clip, or the story behind it
          </p>
        </div>
      </div>

      {/* OPTIONAL TITLE */}
      {showTitle && (
        <div className="mb-3 relative animate-fade-in">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give it a title"
            aria-label="Post title"
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl font-bold text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all text-base"
            maxLength={TITLE_MAX}
          />
          <span className="absolute right-3 top-2.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
            {title.length}/{TITLE_MAX}
          </span>
        </div>
      )}

      {/* MAIN TEXT */}
      <div className="relative">
        <textarea
          ref={textRef}
          value={post}
          onChange={(e) => setPost(e.target.value)}
          placeholder={photos.length || videoFile ? "What happened here?" : "What happened? Tell it your way."}
          aria-label="Post text"
          className="w-full p-4 bg-slate-50/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 focus:bg-white dark:focus:bg-slate-800 resize-none transition-all text-sm sm:text-base font-medium min-h-[110px]"
          rows={3}
          maxLength={POST_MAX}
        />
        <span className="absolute right-3 bottom-3 text-[10px] font-medium text-slate-400 dark:text-slate-500">
          {post.length}/{POST_MAX}
        </span>
      </div>

      {/* OPTIONAL TAGS */}
      {showTags && (
        <div className="mt-3 animate-fade-in">
          <input
            type="text"
            value={tagText}
            onChange={(e) => setTagText(e.target.value)}
            placeholder="street, film, night"
            aria-label="Tags, separated by commas or spaces"
            className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-medium text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
          />
          <p className="mt-1 px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Up to {TAGS_MAX} tags, separated by commas or spaces.
          </p>
        </div>
      )}

      {/* PHOTO PREVIEWS */}
      {photos.length > 0 && (
        <div className="mt-3">
          <ul className="grid grid-cols-3 sm:grid-cols-5 gap-2" aria-label="Selected photos">
            {photos.map((photo, index) => (
              <li key={photo.id} className="relative group aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                <img
                  src={photo.preview}
                  alt={`Photo ${index + 1}: ${photo.file.name}`}
                  className="w-full h-full object-cover rounded-xl border border-slate-200 dark:border-slate-700"
                />
                {index === 0 && photos.length > 1 && (
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold">
                    Cover
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removePhoto(photo.id)}
                  className={`absolute -top-1.5 -right-1.5 ${smallIconButton}`}
                  aria-label={`Remove photo ${index + 1}`}
                  disabled={loading}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
                {photos.length > 1 && (
                  <div className="absolute bottom-1 right-1 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => movePhoto(index, -1)}
                      className={smallIconButton}
                      aria-label={`Move photo ${index + 1} earlier`}
                      disabled={index === 0 || loading}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => movePhoto(index, 1)}
                      className={smallIconButton}
                      aria-label={`Move photo ${index + 1} later`}
                      disabled={index === photos.length - 1 || loading}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-1.5 px-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {photos.length}/{IMAGES_MAX} photos{photos.length > 1 && " · the first one is the cover"}
          </p>
        </div>
      )}

      {/* VIDEO PREVIEW */}
      {videoPreview && (
        <div className="relative mt-3 inline-block group">
          <video
            src={videoPreview}
            className="w-52 h-36 object-contain rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm bg-black"
            controls
            muted
          />
          <button
            type="button"
            onClick={clearVideo}
            className="absolute -top-2 -right-2 p-1.5 bg-slate-900/90 text-white rounded-full hover:bg-rose-600 transition-colors shadow-md cursor-pointer"
            title="Remove Video"
            aria-label="Remove video"
            disabled={loading}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <ErrorNotice message={errorMessage} className="mt-3" />

      {/* ACTIONS TOOLBAR */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Add Photos */}
          <div className="relative">
            <input
              id="imageUpload"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
              className="sr-only peer"
              disabled={loading || photos.length >= IMAGES_MAX}
            />
            <label htmlFor="imageUpload" className={toolButton}>
              <ImageIcon className="w-4 h-4 text-rose-500" />
              <span>{photos.length ? "Add More" : "Add Photos"}</span>
            </label>
          </div>

          {/* Add Video */}
          <div className="relative">
            <input
              id="videoUpload"
              type="file"
              accept="video/*"
              onChange={handleVideoChange}
              className="sr-only peer"
              disabled={loading}
            />
            <label htmlFor="videoUpload" className={toolButton}>
              <Video className="w-4 h-4 text-rose-500" />
              <span>{videoFile ? "Change Video" : "Add Video"}</span>
            </label>
          </div>

          <button
            type="button"
            onClick={() => setShowTitle((prev) => !prev)}
            className={toggleButton(showTitle)}
          >
            <Type className="w-4 h-4" />
            <span>{showTitle ? "Remove Title" : "Add Title"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTags((prev) => !prev)}
            className={toggleButton(showTags)}
          >
            <Hash className="w-4 h-4" />
            <span>{showTags ? "Remove Tags" : "Add Tags"}</span>
          </button>
        </div>

        {/* Post Button */}
        <button
          className="bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white px-5 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md shadow-rose-500/20 hover:shadow-lg transition-all duration-200 disabled:opacity-50 flex items-center gap-2 cursor-pointer active:scale-95 shrink-0"
          disabled={!hasContent || loading}
          onClick={handlePost}
        >
          {uploading ? (
            <>
              <span>
                {uploadProgress.total > 1
                  ? `Uploading ${uploadProgress.done}/${uploadProgress.total}`
                  : "Uploading..."}
              </span>
              <Loader2 className="w-4 h-4 animate-spin" />
            </>
          ) : loading ? (
            <>
              <span>Posting...</span>
              <Loader2 className="w-4 h-4 animate-spin" />
            </>
          ) : (
            <>
              <span>Post</span>
              <Send className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </div>
    </div>
  );
}
