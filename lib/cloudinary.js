import crypto from "crypto";

// Server-only Cloudinary helpers. Needs these in .env.local:
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
const config = () => ({
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
});

export const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = config();
  return !!(cloudName && apiKey && apiSecret);
};

// Turns a delivery URL from our own cloud into what destroy needs:
//   https://res.cloudinary.com/<cloud>/video/upload/v1712345/folder/clip.mp4
//   -> { resourceType: "video", publicId: "folder/clip" }
// Returns null for URLs from anywhere else, so we never touch other files.
export function parseCloudinaryUrl(url) {
  if (typeof url !== "string") return null;

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") {
    return null;
  }

  const [cloud, resourceType, deliveryType, ...rest] = parsed.pathname
    .split("/")
    .filter(Boolean);
  if (cloud !== config().cloudName) return null;
  if (!["image", "video", "raw"].includes(resourceType)) return null;
  if (deliveryType !== "upload" || rest.length === 0) return null;

  // Uploads return URLs as v<version>/<public id>.<ext>. Anything before the
  // version (transformations) is dropped.
  const versionAt = rest.findIndex((part) => /^v\d+$/.test(part));
  const idParts = versionAt === -1 ? rest : rest.slice(versionAt + 1);
  if (idParts.length === 0) return null;

  let publicId = idParts.map(decodeURIComponent).join("/");
  // raw files keep their extension in the public id; images and videos don't
  if (resourceType !== "raw") publicId = publicId.replace(/\.[^/.]+$/, "");
  if (!publicId) return null;

  return { resourceType, publicId };
}

const sign = (params, apiSecret) => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
};

// ── Signed uploads ──
// The browser uploads straight to Cloudinary, but only with parameters this
// server signed. Each user can only upload into their own folder.

export const userFolder = (userId) => `takusa/u/${userId}`;

// Formats Cloudinary will accept, and the extension used to show them.
// Browsers can't show HEIC or MOV everywhere, so Cloudinary converts those.
const FORMATS = {
  image: {
    jpg: "jpg", jpeg: "jpg", png: "png", webp: "webp", avif: "avif",
    gif: "gif", heic: "jpg", heif: "jpg",
  },
  video: { mp4: "mp4", mov: "mp4", m4v: "mp4", webm: "webm" },
};

// What the browser sends to Cloudinary along with the file. Every field
// here except file and api_key must be signed, and must be sent unchanged.
export function signUpload(userId, kind) {
  const { cloudName, apiKey, apiSecret } = config();
  const params = {
    allowed_formats: Object.keys(FORMATS[kind]).join(","),
    folder: userFolder(userId),
    timestamp: Math.floor(Date.now() / 1000),
    // Photos also get their size, main colours and camera data back
    ...(kind === "image" && { colors: "true", image_metadata: "true" }),
  };
  return {
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/${kind}/upload`,
    params: { ...params, api_key: apiKey, signature: sign(params, apiSecret) },
  };
}

// Checks an upload result the browser passed on, and returns the URL to
// save, or null if it isn't a genuine upload into this user's folder.
// Cloudinary signs public_id and version in every upload response, so a
// matching signature proves the file was uploaded with our keys.
export function verifyUpload(upload, userId, kind) {
  const { cloudName, apiSecret } = config();
  const { publicId, version, format, signature } = upload || {};

  const ownFile = new RegExp(`^${userFolder(userId)}/[\\w-]{1,100}$`);
  if (typeof publicId !== "string" || !ownFile.test(publicId)) return null;
  if (typeof version !== "number" || !Number.isSafeInteger(version)) return null;
  if (typeof signature !== "string" || !/^[a-f0-9]{40}$/.test(signature)) {
    return null;
  }
  const extension = FORMATS[kind][format];
  if (!extension) return null;

  const expected = sign({ public_id: publicId, version }, apiSecret);
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))) {
    return null;
  }

  return `https://res.cloudinary.com/${cloudName}/${kind}/upload/v${version}/${publicId}.${extension}`;
}

// Deletes one uploaded file. Resolves to Cloudinary's result
// ("ok" or "not found"); throws on network, auth or config errors.
export async function destroyAsset({ publicId, resourceType = "image" }) {
  const { cloudName, apiKey, apiSecret } = config();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not set");
  }

  // invalidate also clears the CDN copy, so the file stops loading everywhere
  const params = {
    invalidate: "true",
    public_id: publicId,
    timestamp: Math.floor(Date.now() / 1000),
  };
  const body = new URLSearchParams({
    ...params,
    api_key: apiKey,
    signature: sign(params, apiSecret),
  });

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
    { method: "POST", body }
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || `Cloudinary returned ${res.status}`);
  }
  return data.result;
}
