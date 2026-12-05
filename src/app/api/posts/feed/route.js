import Post from "@/../models/Post";
import User from "@/../models/User";
import { getAuthUser, jsonError } from "@/../lib/apiAuth";

export async function GET(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const skip = parseInt(searchParams.get("skip")) || 0;
    const limit = parseInt(searchParams.get("limit")) || 5;

    const posts = await Post.find()
      .populate({ path: "user", select: "name role", model: User })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return Response.json({
      posts,
      hasMore: posts.length === limit, // If returned less than limit → no more posts
    });
  } catch (err) {
    console.error("Feed API error:", err);
    return Response.json({ error: "Failed to load feed" }, { status: 500 });
  }
}
