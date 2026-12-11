import { NextResponse } from "next/server";
import User from "@/../models/User";
import Post from "@/../models/Post";
import { getAuthUser, isValidId, jsonError } from "@/../lib/apiAuth";
import { feedFilter } from "@/../lib/feedFilter";
import { BIO_MAX } from "@/../lib/limits";
import { destroyAsset, isCloudinaryConfigured, verifyUpload } from "@/../lib/cloudinary";
import { isStillUsed } from "@/../lib/assetUsage";

// Removes a replaced or removed profile picture, unless a post (or another
// profile) still shows the same file. Logged, not reported: the profile
// itself has already been saved.
async function deleteOldAvatar(avatar, userId) {
  if (!avatar?.publicId || !isCloudinaryConfigured()) return;
  try {
    if (await isStillUsed({ resourceType: "image", publicId: avatar.publicId })) return;
    const result = await destroyAsset({ publicId: avatar.publicId });
    if (result !== "ok" && result !== "not found") {
      console.error(`User ${userId}: Cloudinary said "${result}" for the old picture`);
    }
  } catch (e) {
    console.error(`User ${userId}: couldn't delete the old picture:`, e.message);
  }
}

// Updates your own profile. Body, every field optional:
//   bio:    text, up to BIO_MAX characters ("" clears it)
//   avatar: a Cloudinary upload result { publicId, version, format, signature }
//           from a signed upload, or null to remove the picture
//   coverPostId: the id of one of your photo posts to use as the cover, or
//           null to remove it
export async function PATCH(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const body = (await req.json().catch(() => null)) || {};
    const set = {};
    const unset = {};

    if ("bio" in body) {
      if (typeof body.bio !== "string") return jsonError("Invalid bio", 400);
      const bio = body.bio.replace(/\s+/g, " ").trim();
      if (bio.length > BIO_MAX) {
        return jsonError(`Your bio can be at most ${BIO_MAX} characters`, 400);
      }
      if (bio) set.bio = bio;
      else unset.bio = "";
    }

    if ("avatar" in body) {
      if (body.avatar === null) {
        unset.avatar = "";
      } else {
        const url = verifyUpload(body.avatar, auth.id, "image");
        if (!url) return jsonError("That picture couldn't be used. Please upload it again.", 400);
        set.avatar = { url, publicId: body.avatar.publicId };
      }
    }

    if ("coverPostId" in body) {
      if (body.coverPostId === null) {
        unset.coverPost = "";
      } else {
        if (!isValidId(body.coverPostId)) return jsonError("Invalid post id", 400);
        const ownPhotoPost = await Post.exists({
          _id: body.coverPostId,
          user: auth.id,
          ...feedFilter("photos", null),
        });
        if (!ownPhotoPost) return jsonError("Only your own photo posts can be the cover", 400);
        set.coverPost = body.coverPostId;
      }
    }

    if (!Object.keys(set).length && !Object.keys(unset).length) {
      return jsonError("Nothing to update", 400);
    }

    // The document before the update, to find a picture to delete
    const before = await User.findByIdAndUpdate(
      auth.id,
      {
        ...(Object.keys(set).length && { $set: set }),
        ...(Object.keys(unset).length && { $unset: unset }),
      },
      { runValidators: true }
    )
      .select("avatar")
      .lean();
    if (!before) return jsonError("Unauthorized", 401);

    if ("avatar" in body && before.avatar?.publicId !== set.avatar?.publicId) {
      await deleteOldAvatar(before.avatar, auth.id);
    }

    const user = await User.findById(auth.id).select("bio avatar coverPost").lean();
    return NextResponse.json({
      bio: user?.bio || "",
      avatar: user?.avatar?.url || null,
      coverPostId: user?.coverPost ? String(user.coverPost) : null,
    });
  } catch (e) {
    console.error("Profile update error:", e.message);
    return jsonError("Your profile couldn't be saved.", 500);
  }
}
