import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Post from "@/../models/Post";
import User from "@/../models/User";
import { getAuthUser, isValidId, jsonError } from "@/../lib/apiAuth";
import { feedFilter } from "@/../lib/feedFilter";
import { PINS_MAX } from "@/../lib/limits";

// One member's profile: who they are, their numbers and their pinned photos.
// The email is only included on your own profile.
export async function GET(req, { params }) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { id } = await params;
    if (!isValidId(id)) return jsonError("Invalid user id", 400);

    const isSelf = id === auth.id;
    const user = await User.findById(id)
      .select(`name role bio avatar coverPost createdAt${isSelf ? " email" : ""}`)
      .lean();
    if (!user) return jsonError("Member not found", 404);

    const mine = { user: user._id };
    const [photos, stories, clips, totals, pinned, coverPost] = await Promise.all([
      Post.countDocuments({ ...mine, ...feedFilter("photos", null) }),
      Post.countDocuments({ ...mine, ...feedFilter("stories", null) }),
      Post.countDocuments({ ...mine, ...feedFilter("clips", null) }),
      Post.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(id) } },
        {
          $group: {
            _id: null,
            likes: { $sum: { $size: { $ifNull: ["$likes", []] } } },
            // Every photo, counting the one in imageUrl on older posts
            frames: {
              $sum: {
                $cond: [
                  { $gt: [{ $size: { $ifNull: ["$images", []] } }, 0] },
                  { $size: "$images" },
                  { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ["$imageUrl", ""] } }, 0] }, 1, 0] },
                ],
              },
            },
          },
        },
      ]),
      Post.find({ ...mine, pinnedAt: { $exists: true } })
        .select("title images imageUrl pinnedAt")
        .sort({ pinnedAt: -1 })
        .limit(PINS_MAX)
        .lean(),
      // A deleted post simply leaves no cover
      user.coverPost
        ? Post.findOne({ _id: user.coverPost, user: user._id }).select("title images imageUrl").lean()
        : null,
    ]);
    const coverImage = coverPost && (coverPost.images?.[0] || (coverPost.imageUrl && { url: coverPost.imageUrl }));

    return NextResponse.json({
      profile: {
        id: String(user._id),
        name: user.name,
        role: user.role || null,
        bio: user.bio || "",
        avatar: user.avatar?.url || null,
        cover: coverImage
          ? { postId: String(coverPost._id), url: coverImage.url, color: coverImage.color || null }
          : null,
        joinedAt: user.createdAt || null,
        ...(isSelf && { email: user.email }),
        isSelf,
      },
      stats: {
        posts: photos + stories + clips,
        // Posts of each kind, for the tabs
        photoPosts: photos,
        stories,
        clips,
        // Single photos across all posts, and likes received
        photos: totals[0]?.frames || 0,
        likes: totals[0]?.likes || 0,
      },
      pinned,
    });
  } catch (e) {
    console.error("Profile error:", e.message);
    return jsonError("This profile couldn't be loaded.", 500);
  }
}
