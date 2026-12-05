import { NextResponse } from "next/server";
import connectDB from "../../../../lib/connectDB";
import User from "../../../../models/User";
import bcrypt from "bcrypt";
import { jsonError } from "../../../../lib/apiAuth";

const EMAIL_TAKEN = "An account with this email already exists";

export async function POST(req) {
  try {
    const { name, email, password } =
      (await req.json().catch(() => null)) || {};

    if (
      ![name, email, password].every((v) => typeof v === "string" && v.trim())
    ) {
      return jsonError("Name, email and password are required", 400);
    }

    await connectDB();
    if (await User.exists({ email })) return jsonError(EMAIL_TAKEN, 409);

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role: "user" });

    return NextResponse.json({ message: "User was created Successfully!" });
  } catch (e) {
    // Duplicate key: the same email was registered at the same moment
    if (e.code === 11000) return jsonError(EMAIL_TAKEN, 409);

    console.error("Registration failed:", e.message);
    return jsonError("Registration failed", 500);
  }
}
