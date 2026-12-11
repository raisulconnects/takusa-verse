import Post from "../models/Post";
import User from "../models/User";
import { parseCloudinaryUrl } from "./cloudinary";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Whether any post or profile picture still uses this Cloudinary file, so it
// mustn't be deleted. Profile pictures and post photos are uploaded into the
// same folder, so one file could end up as both. The same file can be
// written as different URLs (with or without a version or transformation),
// so URLs are compared by the file they point to, not as text.
export async function isStillUsed({ resourceType, publicId }) {
  if (resourceType === "image") {
    // Photos saved in the new format, and profile pictures, carry their public id
    const [inPost, inAvatar] = await Promise.all([
      Post.exists({ "images.publicId": publicId }),
      User.exists({ "avatar.publicId": publicId }),
    ]);
    if (inPost || inAvatar) return true;
  }

  // Older URLs: narrow down to URLs that end in this public id, then check
  // each one properly
  const endsWithId = new RegExp(`/${escapeRegex(publicId)}(\\.[^/.]+)?$`);
  const field = resourceType === "video" ? "videoUrl" : "imageUrl";
  const candidates = await Post.find({
    $or: [{ [field]: endsWithId }, { "images.url": endsWithId }],
  })
    .select("imageUrl videoUrl images.url")
    .lean();

  return candidates.some((post) =>
    [post.imageUrl, post.videoUrl, ...(post.images || []).map((i) => i.url)]
      .map(parseCloudinaryUrl)
      .some((other) => other?.resourceType === resourceType && other.publicId === publicId)
  );
}
