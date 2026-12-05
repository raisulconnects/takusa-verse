import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "./authOptions";
import connectDB from "./connectDB";
import User from "../models/User";

export const isValidId = (value) =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

export const jsonError = (message, status) =>
  NextResponse.json({ message }, { status });

// Returns { id, role } for the logged-in user, or null.
// The user is re-read from the DB so deleted users and role changes
// take effect immediately. DB errors throw, so call this inside try.
export async function getAuthUser() {
  const session = await getServerSession(authOptions);
  const id = session?.user?.id;
  if (!isValidId(id)) return null;

  await connectDB();
  const user = await User.findById(id).select("role").lean();
  return user ? { id: String(user._id), role: user.role } : null;
}
