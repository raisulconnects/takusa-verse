import { createHmac } from "node:crypto";
import RateLimit from "../models/RateLimit";

export const TOO_MANY = "Too many attempts. Please try again later.";

const MINUTE = 60 * 1000;
export const LIMITS = {
  loginPerAccount: { max: 5, windowMs: 15 * MINUTE }, // IP and email together
  loginPerIp: { max: 20, windowMs: 15 * MINUTE },
  registerPerIp: { max: 10, windowMs: 60 * MINUTE },
  // One signature covers every file of one kind in a post
  uploadSignPerUser: { max: 30, windowMs: 15 * MINUTE },
};

// Vercel sets these headers. Elsewhere they can be sent by the client, so a
// different host needs a proxy that overwrites them.
export function getClientIp(getHeader) {
  const value =
    getHeader("x-vercel-forwarded-for") ||
    getHeader("x-real-ip") ||
    getHeader("x-forwarded-for") ||
    "";
  return value.split(",")[0].trim() || "unknown";
}

// IPs and emails are only stored as keyed hashes
export const limitKey = (...parts) =>
  createHmac("sha256", process.env.NEXTAUTH_SECRET || "")
    .update(parts.join("\n"))
    .digest("hex");

// Counts an attempt and reports whether it is within the limit. The count is
// updated in a single operation, so parallel requests can't slip past it.
export async function takeAttempt(key, { max, windowMs }) {
  const now = new Date();
  const active = { $gt: ["$expiresAt", now] };
  const update = () =>
    RateLimit.findOneAndUpdate(
      { _id: key },
      [
        {
          $set: {
            count: { $cond: [active, { $add: ["$count", 1] }, 1] },
            expiresAt: {
              $cond: [active, "$expiresAt", new Date(now.getTime() + windowMs)],
            },
          },
        },
      ],
      { upsert: true, new: true }
    ).lean();

  // Two first attempts at once can collide while creating the counter
  const entry = await update().catch((e) => {
    if (e.code !== 11000) throw e;
    return update();
  });

  return entry.count <= max;
}

export const refundAttempt = (key) =>
  RateLimit.updateOne({ _id: key, count: { $gt: 0 } }, { $inc: { count: -1 } });

export const clearAttempts = (key) => RateLimit.deleteOne({ _id: key });
