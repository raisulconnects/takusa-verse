import { NextResponse } from "next/server";
import Post from "../../../../../../models/Post";
import {
  getAuthUser,
  isValidId,
  jsonError,
} from "../../../../../../lib/apiAuth";
import { POST_MAX } from "../../../../../../lib/limits";

export async function PUT(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid post id", 400);

    const { updatedText } = (await req.json().catch(() => null)) || {};
    if (typeof updatedText !== "string") {
      return jsonError("Invalid text", 400);
    }

    if (updatedText.length > POST_MAX) {
      return jsonError(`Post can be at most ${POST_MAX} characters`, 400);
    }

    const post = await Post.findById(id)
      .select("user images imageUrl videoUrl")
      .lean();
    if (!post) return jsonError("Post not found", 404);

    // Only the author can edit, admins included
    if (String(post.user) !== auth.id) return jsonError("Forbidden", 403);

    // Same rule as the model: updates skip its validator
    const hasMedia =
      post.images?.length > 0 || !!post.imageUrl || !!post.videoUrl;
    if (!updatedText.trim() && !hasMedia) {
      return jsonError("Post must contain text, a photo, or a video.", 400);
    }

    await Post.findByIdAndUpdate(id, { post: updatedText });

    return NextResponse.json({ message: "Post Edited Succesfully!" });
  } catch (e) {
    console.error(e.message);
    return jsonError("Error Occured!", 500);
  }
}
