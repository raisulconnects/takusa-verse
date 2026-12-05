import { NextResponse } from "next/server";
import Comment from "../../../../../models/Comment";
import { revalidateTag } from "next/cache";
import { getAuthUser, isValidId, jsonError } from "../../../../../lib/apiAuth";

export async function DELETE(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid comment id", 400);

    const comment = await Comment.findById(id).select("userId").lean();
    if (!comment) return jsonError("Comment not found", 404);

    if (auth.role !== "admin" && String(comment.userId) !== auth.id) {
      return jsonError("Forbidden", 403);
    }

    await Comment.findByIdAndDelete(id);

    revalidateTag("allPosts");
    return NextResponse.json({ message: "Comment Deleted Successfully!" });
  } catch (e) {
    console.error(e.message);
    return jsonError("Something went wrong", 500);
  }
}
