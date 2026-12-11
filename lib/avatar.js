// Profile pictures. Used by the API and the pages, so plain JavaScript.

// The fields of a user that posts, comments and profiles show about them
export const PUBLIC_USER_FIELDS = "name role avatar";

// A square copy of a profile picture, cropped around the face when Cloudinary
// finds one. Pictures from elsewhere are returned as they are.
export function avatarSrc(avatar, size = 256) {
  const url = typeof avatar === "string" ? avatar : avatar?.url;
  if (!url) return null;
  if (!url.includes("res.cloudinary.com/") || !url.includes("/image/upload/")) return url;
  return url.replace(
    "/image/upload/",
    `/image/upload/c_fill,g_face,w_${size},h_${size},q_auto,f_auto/`
  );
}
