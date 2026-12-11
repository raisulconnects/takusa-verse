import { NextResponse } from "next/server";
import Post from "@/../models/Post";
import { getAuthUser, isValidId, jsonError } from "@/../lib/apiAuth";
import { feedFilter } from "@/../lib/feedFilter";
import { PINS_MAX } from "@/../lib/limits";

// Pins your own photo post to your profile, or unpins it. Body: { pinned }.
export async function PUT(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid post id", 400);

    const { pinned } = (await req.json().catch(() => null)) || {};
    if (typeof pinned !== "boolean") return jsonError("pinned must be true or false", 400);

    const post = await Post.findById(id).select("user").lean();
    if (!post) return jsonError("Post not found", 404);
    // Only the author pins, admins included: it's their profile
    if (String(post.user) !== auth.id) return jsonError("Forbidden", 403);

    if (!pinned) {
      await Post.updateOne({ _id: id }, { $unset: { pinnedAt: "" } });
      return NextResponse.json({ pinned: false });
    }

    if (!(await Post.exists({ _id: id, ...feedFilter("photos", null) }))) {
      return jsonError("Only photo posts can be pinned", 400);
    }
    const count = await Post.countDocuments({
      user: auth.id,
      pinnedAt: { $exists: true },
      _id: { $ne: id },
    });
    if (count >= PINS_MAX) {
      return jsonError(`You can pin up to ${PINS_MAX} posts. Unpin one first.`, 400);
    }

    // Already pinned posts keep their place
    await Post.updateOne({ _id: id, pinnedAt: { $exists: false } }, { $set: { pinnedAt: new Date() } });
    return NextResponse.json({ pinned: true });
  } catch (e) {
    console.error("Pin error:", e.message);
    return jsonError("That couldn't be changed. Please try again.", 500);
  }
}
