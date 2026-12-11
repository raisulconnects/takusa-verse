export const dynamic = "force-dynamic"; // ✅ disables Next.js caching for this route
export const revalidate = 0; // ✅ prevents ISR caching

import { NextResponse } from "next/server";
import Comment from "../../../../models/Comment";
import Post from "../../../../models/Post";
import User from "../../../../models/User";
import { getAuthUser, isValidId, jsonError } from "../../../../lib/apiAuth";
import { COMMENT_MAX } from "../../../../lib/limits";
import { PUBLIC_USER_FIELDS } from "../../../../lib/avatar";

export async function POST(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { comment, postId } = (await req.json().catch(() => null)) || {};

    if (!isValidId(postId) || typeof comment !== "string" || !comment.trim()) {
      return jsonError("Invalid fields", 400);
    }

    if (comment.length > COMMENT_MAX) {
      return jsonError(`Comment can be at most ${COMMENT_MAX} characters`, 400);
    }

    if (!(await Post.exists({ _id: postId }))) {
      return jsonError("Post not found", 404);
    }

    const newComment = await Comment.create({
      userId: auth.id,
      comment,
      postId,
    });

    const updatedPost = await Post.findByIdAndUpdate(postId, {
      $push: { comments: newComment },
    });

    // The post was deleted while the comment was being saved
    if (!updatedPost) {
      await Comment.findByIdAndDelete(newComment._id);
      return jsonError("Post not found", 404);
    }

    return NextResponse.json({
      message: "Comment and Post Updated!",
      comment: newComment,
    });
  } catch (e) {
    console.error(e.message);
    return jsonError("Error Occured", 500);
  }
}

export async function GET(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get("postId");
    if (!isValidId(postId)) return jsonError("Invalid post id", 400);

    const allComments = await Comment.find({ postId })
      .populate({ path: "userId", select: PUBLIC_USER_FIELDS, model: User })
      .sort({ createdAt: -1 });

    return NextResponse.json({ data: allComments });
  } catch (e) {
    console.error(e.message);
    return jsonError("Something went wrong", 500);
  }
}
