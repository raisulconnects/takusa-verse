import { NextResponse } from "next/server";
import connectDB from "../../../../lib/connectDB";
import User from "../../../../models/User";
import bcrypt from "bcrypt";
import { jsonError } from "../../../../lib/apiAuth";
import {
  NAME_MAX,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN,
  isValidEmail,
  normalizeEmail,
} from "../../../../lib/limits";
import {
  LIMITS,
  TOO_MANY,
  getClientIp,
  limitKey,
  takeAttempt,
} from "../../../../lib/rateLimit";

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

    const cleanName = name.trim();
    const cleanEmail = normalizeEmail(email);

    if (cleanName.length > NAME_MAX) {
      return jsonError(`Name can be at most ${NAME_MAX} characters`, 400);
    }
    if (!isValidEmail(cleanEmail)) {
      return jsonError("Enter a valid email address", 400);
    }
    if (password.length < PASSWORD_MIN) {
      return jsonError(
        `Password must be at least ${PASSWORD_MIN} characters`,
        400
      );
    }
    if (Buffer.byteLength(password) > PASSWORD_MAX_BYTES) {
      return jsonError("Password is too long", 400);
    }

    await connectDB();

    const ip = getClientIp((header) => req.headers.get(header));
    if (!(await takeAttempt(limitKey("register", ip), LIMITS.registerPerIp))) {
      return jsonError(TOO_MANY, 429);
    }

    // Case-insensitive, to also match older accounts stored with capitals
    const taken = await User.exists({ email: cleanEmail }).collation({
      locale: "en",
      strength: 2,
    });
    if (taken) return jsonError(EMAIL_TAKEN, 409);

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      role: "user",
    });

    return NextResponse.json({ message: "User was created Successfully!" });
  } catch (e) {
    // Duplicate key: the same email was registered at the same moment
    if (e.code === 11000) return jsonError(EMAIL_TAKEN, 409);

    console.error("Registration failed:", e.message);
    return jsonError("Registration failed", 500);
  }
}
