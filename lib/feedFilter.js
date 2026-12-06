import { TAG_MAX } from "./limits";

// The kinds of post the feed can be narrowed to. A post is a clip when it has
// a video, photos when it has photos, and a story (short or long) otherwise.
export const FEED_KINDS = ["photos", "stories", "clips"];

const hasVideo = { videoUrl: { $nin: [null, ""] } };
const noVideo = { videoUrl: { $in: [null, ""] } };
// Old posts keep their one photo in imageUrl until they are migrated
const hasPhotos = { $or: [{ "images.0": { $exists: true } }, { imageUrl: { $nin: [null, ""] } }] };
const noPhotos = { "images.0": { $exists: false }, imageUrl: { $in: [null, ""] } };

const KIND_FILTERS = {
  clips: hasVideo,
  photos: { ...noVideo, ...hasPhotos },
  stories: { ...noVideo, ...noPhotos },
};

/**
 * "#Street " -> "street"; null if it can't be a tag
 * @param {unknown} tag
 * @returns {string | null}
 */
export function cleanTagParam(tag) {
  if (typeof tag !== "string") return null;
  const clean = tag.trim().replace(/^#+/, "").toLowerCase();
  // Same rules as the tags the API stores, so every tag link filters
  return clean && clean.length <= TAG_MAX && !/[\s,]/.test(clean) ? clean : null;
}

/**
 * A MongoDB filter for the feed's kind and tag: {} for neither, or null if
 * either value is invalid
 * @param {string | null} kind
 * @param {string | null} tag
 */
export function feedFilter(kind, tag) {
  /** @type {Record<string, unknown>} */
  const filter = {};
  if (kind) {
    if (!FEED_KINDS.includes(kind)) return null;
    Object.assign(filter, KIND_FILTERS[/** @type {keyof typeof KIND_FILTERS} */ (kind)]);
  }
  if (tag) {
    const clean = cleanTagParam(tag);
    if (!clean) return null;
    filter.tags = clean;
  }
  return filter;
}
