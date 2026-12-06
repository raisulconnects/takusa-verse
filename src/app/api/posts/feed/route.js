import Post from "@/../models/Post";
import User from "@/../models/User";
import { getAuthUser, isValidId, jsonError } from "@/../lib/apiAuth";
import withCommentCounts from "@/../lib/withCommentCounts";
import { feedFilter } from "@/../lib/feedFilter";

const MAX_LIMIT = 20;

// Pages are requested as "posts older than the last one I have", so posts
// added or deleted while scrolling don't shift the pages.
export async function GET(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const limit = Math.min(
      Math.max(parseInt(searchParams.get("limit")) || 5, 1),
      MAX_LIMIT
    );
    const before = searchParams.get("before");
    const beforeId = searchParams.get("beforeId");

    // Kind and tag narrow the feed; unknown values are refused
    const narrowed = feedFilter(searchParams.get("kind"), searchParams.get("tag"));
    if (!narrowed) return jsonError("Invalid filter", 400);

    let filter = {};
    if (before !== null || beforeId !== null) {
      const date = new Date(before ?? "");
      if (Number.isNaN(date.getTime()) || !isValidId(beforeId)) {
        return jsonError("Invalid cursor", 400);
      }
      // _id breaks ties between posts created at the same instant
      filter = {
        $or: [
          { createdAt: { $lt: date } },
          { createdAt: date, _id: { $lt: beforeId } },
        ],
      };
    }

    // One extra post shows whether another page exists
    const found = await Post.find({ $and: [narrowed, filter] })
      .populate({ path: "user", select: "name role", model: User })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean();

    return Response.json({
      posts: await withCommentCounts(found.slice(0, limit)),
      hasMore: found.length > limit,
    });
  } catch (err) {
    console.error("Feed API error:", err);
    return Response.json({ error: "Failed to load feed" }, { status: 500 });
  }
}
