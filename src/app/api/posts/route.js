import { NextResponse } from "next/server";
import Post from "../../../../models/Post";
import { revalidateTag } from "next/cache";
import { getAuthUser, jsonError } from "../../../../lib/apiAuth";
import { verifyUpload } from "../../../../lib/cloudinary";
import {
  ALT_MAX,
  IMAGES_MAX,
  POST_MAX,
  TAG_MAX,
  TAGS_MAX,
  TITLE_MAX,
  cleanTags,
} from "../../../../lib/limits";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const isOptionalString = (v) => v == null || typeof v === "string";
const isDimension = (v) => Number.isInteger(v) && v > 0 && v <= 100_000;
const shortText = (v, max) =>
  typeof v === "string" && v.trim() && v.length <= max ? v.trim() : undefined;

// Keeps only the camera fields we store, each within a sane length
function cleanExif(exif) {
  if (!exif || typeof exif !== "object") return undefined;
  const clean = {
    camera: shortText(exif.camera, 100),
    lens: shortText(exif.lens, 100),
    aperture: shortText(exif.aperture, 20),
    shutter: shortText(exif.shutter, 20),
    iso:
      Number.isInteger(exif.iso) && exif.iso > 0 && exif.iso < 10_000_000
        ? exif.iso
        : undefined,
  };
  const kept = Object.entries(clean).filter(([, v]) => v !== undefined);
  return kept.length ? Object.fromEntries(kept) : undefined;
}

// Returns the photo to save, or an error message
function cleanImage(image, userId) {
  if (!image || typeof image !== "object") return { error: "Invalid photo" };

  const url = verifyUpload(image, userId, "image");
  if (!url) return { error: "A photo wasn't uploaded properly. Please try again." };

  if (!isDimension(image.width) || !isDimension(image.height)) {
    return { error: "A photo is missing its size" };
  }
  if (image.alt != null && (typeof image.alt !== "string" || image.alt.length > ALT_MAX)) {
    return { error: `Photo descriptions can be at most ${ALT_MAX} characters` };
  }

  return {
    image: {
      url,
      publicId: image.publicId,
      width: image.width,
      height: image.height,
      color:
        typeof image.color === "string" && /^#[0-9a-f]{6}$/i.test(image.color)
          ? image.color.toLowerCase()
          : undefined,
      alt: image.alt?.trim() || undefined,
      exif: cleanExif(image.exif),
    },
  };
}

export async function POST(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    // Only these fields are accepted from the client
    const {
      title,
      post,
      images = [],
      video = null,
      tags = [],
    } = (await req.json().catch(() => null)) || {};

    if (
      !isOptionalString(title) ||
      !isOptionalString(post) ||
      !Array.isArray(images) ||
      (video !== null && typeof video !== "object")
    ) {
      return jsonError("Invalid fields", 400);
    }

    if (title?.length > TITLE_MAX) {
      return jsonError(`Title can be at most ${TITLE_MAX} characters`, 400);
    }
    if (post?.length > POST_MAX) {
      return jsonError(`Post can be at most ${POST_MAX} characters`, 400);
    }
    if (images.length > 0 && video) {
      return jsonError("A post can have photos or a video, not both", 400);
    }
    if (images.length > IMAGES_MAX) {
      return jsonError(`A post can have at most ${IMAGES_MAX} photos`, 400);
    }

    const cleanedTags = cleanTags(tags);
    if (!cleanedTags) {
      return jsonError(
        `Use at most ${TAGS_MAX} tags of up to ${TAG_MAX} characters each`,
        400
      );
    }

    const savedImages = [];
    for (const image of images) {
      const result = cleanImage(image, auth.id);
      if (result.error) return jsonError(result.error, 400);
      savedImages.push(result.image);
    }
    if (new Set(savedImages.map((i) => i.publicId)).size !== savedImages.length) {
      return jsonError("The same photo was added twice", 400);
    }

    let videoUrl = null;
    if (video) {
      videoUrl = verifyUpload(video, auth.id, "video");
      if (!videoUrl) {
        return jsonError("The video wasn't uploaded properly. Please try again.", 400);
      }
    }

    if (!post?.trim() && savedImages.length === 0 && !videoUrl) {
      return jsonError("Missing required fields", 400);
    }

    const the_post = await Post.create({
      user: auth.id,
      kind: savedImages.length ? "photo" : "story",
      title: title || "",
      post: post || "",
      images: savedImages,
      tags: cleanedTags,
      videoUrl,
    });

    revalidateTag("allPosts");

    return NextResponse.json({
      message: "Post was Created Successfully!",
      the_post,
    });
  } catch (e) {
    console.error(e.message);
    return jsonError("Failed to create post", 500);
  }
}
