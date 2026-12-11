import { NextResponse } from "next/server";
import Post from "../../../../../models/Post";
import User from "../../../../../models/User";
import { getAuthUser, isValidId, jsonError } from "../../../../../lib/apiAuth";
import withCommentCounts from "../../../../../lib/withCommentCounts";
import { feedFilter } from "../../../../../lib/feedFilter";
import { pageQuery } from "../../../../../lib/pageQuery";
import { PUBLIC_USER_FIELDS } from "../../../../../lib/avatar";

// A page of one member's posts, newest first. Optional `kind` (photos,
// stories or clips) and the paging of lib/pageQuery.js.
export async function GET(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { userId } = await params;
    if (!isValidId(userId)) return jsonError("Invalid user id", 400);

    const { searchParams } = new URL(req.url);
    const page = pageQuery(searchParams, 12);
    if (!page) return jsonError("Invalid cursor", 400);

    const narrowed = feedFilter(searchParams.get("kind"), null);
    if (!narrowed) return jsonError("Invalid filter", 400);

    const found = await Post.find({ $and: [{ user: userId }, narrowed, page.filter] })
      .populate({ path: "user", select: PUBLIC_USER_FIELDS, model: User })
      .sort({ createdAt: -1, _id: -1 })
      .limit(page.limit + 1)
      .lean();

    return NextResponse.json({
      posts: await withCommentCounts(found.slice(0, page.limit)),
      hasMore: found.length > page.limit,
    });
  } catch (e) {
    console.error("Profile posts error:", e.message);
    return jsonError("Your posts couldn't be loaded.", 500);
  }
}
