import mongoose from "mongoose";
import { ALT_MAX, IMAGES_MAX, TAGS_MAX } from "../lib/limits";

// One photo in a post. See docs/photo-data-decision.md.
const ImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true }, // Cloudinary public_id
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    color: { type: String }, // main colour, "#rrggbb"
    alt: { type: String, maxlength: ALT_MAX },
    exif: {
      type: new mongoose.Schema(
        {
          camera: String,
          lens: String,
          aperture: String, // "f/2.8"
          shutter: String, // "1/250"
          iso: Number,
        },
        { _id: false }
      ),
      default: undefined,
    },
  },
  { _id: false }
);

const PostSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // "photo" when the post has photos, otherwise "story" (a blog post)
    kind: { type: String, enum: ["photo", "story"], default: "story" },
    title: { type: String },
    post: {
      type: String,
      validate: {
        validator: function (v) {
          return (
            !!(v && v.trim()) ||
            this.images?.length > 0 ||
            !!this.imageUrl ||
            !!this.videoUrl
          );
        },
        message: "Post must contain text, a photo, or a video.",
      },
    },
    images: {
      type: [ImageSchema],
      default: [],
      validate: {
        validator: (v) => v.length <= IMAGES_MAX,
        message: `A post can have at most ${IMAGES_MAX} photos.`,
      },
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (v) => v.length <= TAGS_MAX,
        message: `A post can have at most ${TAGS_MAX} tags.`,
      },
    },
    likes: { type: [String], default: [] }, // ✅ prevent undefined
    // Old single-photo field. scripts/migrate-photo-posts.mjs moves it into
    // images; drop it once every database has been migrated.
    imageUrl: { type: String, default: undefined },
    videoUrl: { type: String, default: null },
    // Set when the author pins this photo post to their profile
    pinnedAt: { type: Date, default: undefined },
    comments: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Comment",
      default: [],
    }, // ✅ prevent undefined
  },
  { timestamps: true }
);

PostSchema.index({ "images.publicId": 1 });
// A profile's posts, newest first, and its pinned posts
PostSchema.index({ user: 1, createdAt: -1 });
PostSchema.index({ user: 1, pinnedAt: -1 }, { partialFilterExpression: { pinnedAt: { $exists: true } } });
PostSchema.index({ tags: 1, createdAt: -1 });

export default mongoose.models.Post || mongoose.model("Post", PostSchema);
