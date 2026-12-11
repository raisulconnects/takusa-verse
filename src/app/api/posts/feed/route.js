import Post from "@/../models/Post";
import User from "@/../models/User";
import { getAuthUser, jsonError } from "@/../lib/apiAuth";
import withCommentCounts from "@/../lib/withCommentCounts";
import { feedFilter } from "@/../lib/feedFilter";
import { pageQuery } from "@/../lib/pageQuery";
import { PUBLIC_USER_FIELDS } from "@/../lib/avatar";

// A page of the feed, newest first. See lib/pageQuery.js for the paging.
export async function GET(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { searchParams } = new URL(req.url);
    const page = pageQuery(searchParams);
    if (!page) return jsonError("Invalid cursor", 400);

    // Kind and tag narrow the feed; unknown values are refused
    const narrowed = feedFilter(searchParams.get("kind"), searchParams.get("tag"));
    if (!narrowed) return jsonError("Invalid filter", 400);

    const found = await Post.find({ $and: [narrowed, page.filter] })
      .populate({ path: "user", select: PUBLIC_USER_FIELDS, model: User })
      .sort({ createdAt: -1, _id: -1 })
      .limit(page.limit + 1)
      .lean();

    return Response.json({
      posts: await withCommentCounts(found.slice(0, page.limit)),
      hasMore: found.length > page.limit,
    });
  } catch (err) {
    console.error("Feed API error:", err);
    return Response.json({ error: "Failed to load feed" }, { status: 500 });
  }
}
