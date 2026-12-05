import mongoose from "mongoose";

// Attempt counters. MongoDB deletes each one after expiresAt.
const RateLimitSchema = new mongoose.Schema(
  {
    _id: String,
    count: Number,
    expiresAt: { type: Date, expires: 0 },
  },
  { versionKey: false }
);

export default mongoose.models.RateLimit ||
  mongoose.model("RateLimit", RateLimitSchema);
