import { NextResponse } from "next/server";
import Post from "../../../../../models/Post";
import { getAuthUser, isValidId, jsonError } from "../../../../../lib/apiAuth";
import withCommentCounts from "../../../../../lib/withCommentCounts";

export async function GET(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { userId } = await params;
    if (!isValidId(userId)) return jsonError("Invalid user id", 400);

    const found = await Post.find({ user: userId })
      .sort({ createdAt: -1 })
      .lean();
    const userPosts = await withCommentCounts(found);

    return NextResponse.json({ message: "Users Posts Found!", userPosts });
  } catch (e) {
    console.error(e.message);
    return jsonError("Error, Something went wrong!", 500);
  }
}
