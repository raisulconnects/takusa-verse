import { NextResponse } from "next/server";
import { getAuthUser, jsonError } from "@/../lib/apiAuth";
import { isCloudinaryConfigured, signUpload } from "@/../lib/cloudinary";
import { LIMITS, TOO_MANY, limitKey, takeAttempt } from "@/../lib/rateLimit";

// Gives a logged-in user the signed parameters for uploading photos or a
// video straight to Cloudinary, into their own folder. The signature is
// valid for an hour and can be used for several files.
export async function POST(req) {
  try {
    const auth = await getAuthUser();
    if (!auth) return jsonError("Unauthorized", 401);

    const { kind } = (await req.json().catch(() => null)) || {};
    if (kind !== "image" && kind !== "video") {
      return jsonError("kind must be image or video", 400);
    }

    if (!isCloudinaryConfigured()) {
      console.error("Upload signing: Cloudinary keys are not set");
      return jsonError("Uploads are not available right now", 503);
    }

    const allowed = await takeAttempt(
      limitKey("upload-sign", auth.id),
      LIMITS.uploadSignPerUser
    );
    if (!allowed) return jsonError(TOO_MANY, 429);

    return NextResponse.json(signUpload(auth.id, kind));
  } catch (e) {
    console.error("Upload signing failed:", e.message);
    return jsonError("Uploads are not available right now", 500);
  }
}
