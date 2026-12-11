import { NextResponse } from "next/server";
import Post from "../../../../../models/Post";
import Comment from "../../../../../models/Comment";
import User from "../../../../../models/User";
import { getAuthUser, isValidId, jsonError } from "../../../../../lib/apiAuth";
import withCommentCounts from "../../../../../lib/withCommentCounts";
import {
  destroyAsset,
  isCloudinaryConfigured,
  parseCloudinaryUrl,
} from "../../../../../lib/cloudinary";
import { PUBLIC_USER_FIELDS } from "../../../../../lib/avatar";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Whether any remaining post uses this Cloudinary file. The same file can be
// written as different URLs (with or without a version or transformation),
// so URLs are compared by the file they point to, not as text.
async function isStillUsed({ resourceType, publicId }) {
  // Photos saved in the new format carry their public id
  if (resourceType === "image" && (await Post.exists({ "images.publicId": publicId }))) {
    return true;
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

// Removes a deleted post's photos and video from Cloudinary.
async function deletePostMedia(post) {
  const urls = [
    ...(post.images || []).map((image) => image.url),
    post.imageUrl, // posts from before multi-photo support
    post.videoUrl,
  ].filter(Boolean);
  if (urls.length === 0) return;

  if (!isCloudinaryConfigured()) {
    console.warn(`Post ${post._id}: Cloudinary keys missing, media not deleted`);
    return;
  }

  await Promise.all(
    urls.map(async (url) => {
      const asset = parseCloudinaryUrl(url);
      if (!asset) return; // not one of our uploads

      // Older posts could be created with any URL, so another post could
      // point at the same file. Leave it alone in that case.
      if (await isStillUsed(asset)) return;

      try {
        const result = await destroyAsset(asset);
        if (result !== "ok" && result !== "not found") {
          console.error(`Post ${post._id}: Cloudinary said "${result}" for ${asset.publicId}`);
        }
      } catch (e) {
        console.error(`Post ${post._id}: couldn't delete ${asset.publicId}:`, e.message);
      }
    })
  );
}

export async function DELETE(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid post id", 400);

    const post = await Post.findById(id).select("user").lean();
    if (!post) return jsonError("Post not found", 404);

    if (auth.role !== "admin" && String(post.user) !== auth.id) {
      return jsonError("Forbidden", 403);
    }

    const deletedPost = await Post.findByIdAndDelete(id);
    await Comment.deleteMany({ postId: id });

    // The post is already gone, so a failed file delete is logged, not
    // reported to the user as a failed post delete.
    if (deletedPost) await deletePostMedia(deletedPost);

    return NextResponse.json({
      message: "Post deleted successfully!",
      deletedPost,
    });
  } catch (e) {
    console.error("Error deleting post:", e.message);
    return jsonError("Error occurred while deleting the post", 500);
  }
}

// Toggles the logged-in user's like
export async function PUT(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid post id", 400);

    // Toggle like in one atomic operation
    const updatedPost =
      (await Post.findOneAndUpdate(
        { _id: id, likes: { $in: [auth.id] } },
        { $pull: { likes: auth.id } },
        { new: true }
      )) ||
      (await Post.findByIdAndUpdate(
        id,
        { $addToSet: { likes: auth.id } },
        { new: true }
      ));

    if (!updatedPost) return jsonError("Post not found", 404);

    return NextResponse.json({
      message: "Like toggled successfully",
      likesCount: updatedPost.likes.length,
    });
  } catch (e) {
    console.error("Error in like toggle:", e.message);
    return jsonError("Failed to toggle like", 500);
  }
}

// This API is Used for Single Posts, When we click Show Post, that's when we call this endpoint!
export async function GET(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid post id", 400);

    const post = await Post.findById(id)
      .populate({ path: "user", select: PUBLIC_USER_FIELDS, model: User })
      .lean();
    if (!post) return jsonError("Post not found", 404);

    const [OnePost] = await withCommentCounts([post]);
    return NextResponse.json({ OnePost });
  } catch (e) {
    console.error("Error From Api/Posts/[id]: ", e.message);
    return jsonError("An Error Occured!", 500);
  }
}
