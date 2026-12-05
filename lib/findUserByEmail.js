import User from "../models/User";
import { normalizeEmail } from "./limits";

// Finds an account regardless of the email's case. Older accounts may be
// stored with capital letters, so an exact match is tried first.
export default async function findUserByEmail(email) {
  const exact = await User.findOne({ email }).lean();
  if (exact) return exact;

  const matches = await User.find({ email: normalizeEmail(email) })
    .collation({ locale: "en", strength: 2 })
    .limit(2)
    .lean();

  // Two accounts differing only by case: the exact spelling is required
  return matches.length === 1 ? matches[0] : null;
}
