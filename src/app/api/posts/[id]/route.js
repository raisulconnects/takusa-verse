import { NextResponse } from "next/server";
import Post from "../../../../../models/Post";
import Comment from "../../../../../models/Comment";
import User from "../../../../../models/User";
import { getAuthUser, isValidId, jsonError } from "../../../../../lib/apiAuth";
import withCommentCounts from "../../../../../lib/withCommentCounts";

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
      .populate({ path: "user", select: "name role", model: User })
      .lean();
    if (!post) return jsonError("Post not found", 404);

    const [OnePost] = await withCommentCounts([post]);
    return NextResponse.json({ OnePost });
  } catch (e) {
    console.error("Error From Api/Posts/[id]: ", e.message);
    return jsonError("An Error Occured!", 500);
  }
}
