import { NextResponse } from "next/server";
import connectDB from "../../../../lib/connectDB";
import User from "../../../../models/User";
import bcrypt from "bcrypt";

export async function POST(DATA) {
  await connectDB();
  const { name, email, password } = await DATA.json();
  let hashedPassword = await bcrypt.hash(password, 10);

  await User.create({
    name: name,
    email: email,
    password: hashedPassword,
    role: "user",
  });

  return NextResponse.json({ message: "User was created Successfully!" });
}
