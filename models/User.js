import mongoose from "mongoose";
import { BIO_MAX } from "../lib/limits";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String },
    bio: { type: String, maxlength: BIO_MAX, default: undefined },
    // Profile picture on Cloudinary, in the user's own folder
    avatar: {
      type: new mongoose.Schema(
        { url: { type: String, required: true }, publicId: { type: String, required: true } },
        { _id: false }
      ),
      default: undefined,
    },
    // The photo post shown as the profile's cover, chosen by the user
    coverPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: undefined },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
