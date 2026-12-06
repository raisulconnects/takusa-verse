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
