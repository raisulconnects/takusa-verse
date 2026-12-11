import getPostImages from "@/../lib/postImages";

export type PostImage = {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  color?: string;
  alt?: string;
  exif?: { camera?: string; lens?: string; aperture?: string; shutter?: string; iso?: number };
};

export type FeedPostData = {
  _id: string;
  title?: string;
  post?: string;
  images?: PostImage[];
  imageUrl?: string;
  videoUrl?: string | null;
  tags?: string[];
  likes: string[];
  createdAt: string;
  commentCount?: number;
  pinnedAt?: string | null;
  user?: { _id?: string; name?: string; role?: string; avatar?: { url?: string } | null };
};

// How a post is drawn in the feed. The feed's "Stories" filter covers both
// notes and stories.
export type PostKind = "clip" | "photos" | "story" | "note";

// Text-only posts up to this long, with no title, are short notes
export const NOTE_MAX = 140;

export function kindOf(post: FeedPostData): PostKind {
  if (post.videoUrl) return "clip";
  if (getPostImages(post).length) return "photos";
  if (post.title?.trim() || (post.post ?? "").trim().length > NOTE_MAX) return "story";
  return "note";
}

// "Fujifilm X100V · 23mm · f/2 · 1/250 · ISO 400"
export function exifLine(exif?: PostImage["exif"]) {
  if (!exif) return "";
  return [exif.camera, exif.lens, exif.aperture, exif.shutter, exif.iso && `ISO ${exif.iso}`]
    .filter(Boolean)
    .join(" · ");
}

// Cloudinary makes a still from any of its videos when asked for a .jpg
export function videoPoster(url: string) {
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\//.test(url)) return undefined;
  const still = url
    .replace("/video/upload/", "/video/upload/so_0,w_1280,c_limit/")
    .replace(/\?.*$/, "");
  const last = still.slice(still.lastIndexOf("/") + 1);
  // Swap the file's extension for .jpg, or add .jpg if it has none
  return last.includes(".") ? still.replace(/\.[a-z0-9]+$/i, ".jpg") : `${still}.jpg`;
}
