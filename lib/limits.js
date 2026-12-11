// Input limits, shared by the forms and the API routes
export const NAME_MAX = 50;
export const EMAIL_MAX = 254;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX_BYTES = 72; // bcrypt ignores anything after this
export const TITLE_MAX = 150;
export const POST_MAX = 600;
export const COMMENT_MAX = 500;
export const BIO_MAX = 160;

// Photo posts
export const IMAGES_MAX = 10; // photos per post
export const TAGS_MAX = 10; // tags per post
export const TAG_MAX = 30; // characters per tag
export const ALT_MAX = 300; // characters of alt text per photo
export const IMAGE_BYTES_MAX = 10 * 1024 * 1024; // Cloudinary free plan limit
export const VIDEO_BYTES_MAX = 50 * 1024 * 1024;

// Profiles
export const PINS_MAX = 6; // photo posts pinned to a profile

// Lowercase, trimmed, no leading "#", no duplicates or empty tags.
// Returns null if there are too many or one is too long.
export function cleanTags(tags) {
  if (!Array.isArray(tags) || !tags.every((t) => typeof t === "string")) {
    return null;
  }
  const clean = [
    ...new Set(
      tags.map((t) => t.trim().replace(/^#+/, "").toLowerCase()).filter(Boolean)
    ),
  ];
  // The composer splits on spaces and commas, so a tag never holds one
  if (clean.length > TAGS_MAX || clean.some((t) => t.length > TAG_MAX || /[\s,]/.test(t))) {
    return null;
  }
  return clean;
}

export const normalizeEmail = (email) => email.trim().toLowerCase();

export const isValidEmail = (email) =>
  email.length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
