import { NextResponse } from "next/server";
import Post from "../../../../models/Post";
import { revalidateTag } from "next/cache";
import { getAuthUser, jsonError } from "../../../../lib/apiAuth";
import { POST_MAX, TITLE_MAX } from "../../../../lib/limits";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const isOptionalString = (v) => v == null || typeof v === "string";
const isOptionalUrl = (v) =>
  isOptionalString(v) && (!v || v.startsWith("https://"));

export async function POST(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    // Only these fields are accepted from the client
    const { title, post, imageUrl, videoUrl } =
      (await req.json().catch(() => null)) || {};

    if (
      !isOptionalString(title) ||
      !isOptionalString(post) ||
      !isOptionalUrl(imageUrl) ||
      !isOptionalUrl(videoUrl)
    ) {
      return jsonError("Invalid fields", 400);
    }

    if (title?.length > TITLE_MAX) {
      return jsonError(`Title can be at most ${TITLE_MAX} characters`, 400);
    }
    if (post?.length > POST_MAX) {
      return jsonError(`Post can be at most ${POST_MAX} characters`, 400);
    }

    if (!post?.trim() && !imageUrl && !videoUrl) {
      return jsonError("Missing required fields", 400);
    }

    const the_post = await Post.create({
      user: auth.id,
      title: title || "",
      post: post || "",
      imageUrl: imageUrl || null,
      videoUrl: videoUrl || null,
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
