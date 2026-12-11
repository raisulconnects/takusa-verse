import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import connectDB from "./connectDB";
import findUserByEmail from "./findUserByEmail";
import User from "../models/User";
import { EMAIL_MAX, normalizeEmail } from "./limits";
import {
  LIMITS,
  clearAttempts,
  getClientIp,
  limitKey,
  refundAttempt,
  takeAttempt,
} from "./rateLimit";

// Compared against when no account matches, so both cases take as long
const dummyHash = bcrypt.hash("no-such-account", 10);

/** @type {import("next-auth").AuthOptions} */
export const authOptions = {
  session: {
    strategy: "jwt",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      async authorize(credentials, req) {
        // Reject objects, which could be used as query operators
        if (
          typeof credentials?.email !== "string" ||
          typeof credentials?.password !== "string" ||
          credentials.email.length > EMAIL_MAX
        ) {
          return null;
        }

        let allowed;
        try {
          await connectDB();

          // Looked up first, so every spelling that reaches an account shares
          // its counter
          const user = await findUserByEmail(credentials.email);

          const ip = getClientIp((name) => req?.headers?.[name]);
          const accountKey = limitKey(
            "login",
            ip,
            user
              ? `id:${user._id}`
              : `email:${normalizeEmail(credentials.email)}`
          );
          const ipKey = limitKey("login", ip);

          // Count the attempt before checking the password
          allowed = await takeAttempt(accountKey, LIMITS.loginPerAccount);
          if (allowed && !(await takeAttempt(ipKey, LIMITS.loginPerIp))) {
            allowed = false;
            // The password won't be checked, so don't count it for the account
            await refundAttempt(accountKey);
          }

          if (allowed) {
            const match = await bcrypt.compare(
              credentials.password,
              user?.password || (await dummyHash)
            );
            if (!user || !match) return null;

            // Only failed attempts count. A failure here must not reject a
            // correct password.
            await Promise.all([
              clearAttempts(accountKey),
              refundAttempt(ipKey),
            ]).catch((e) =>
              console.error("Could not reset attempt counts:", e.message)
            );

            const { password, ...userWithOutPassword } = user;
            return userWithOutPassword;
          }
        } catch (e) {
          console.error("Login failed:", e.message);
          // Not a credentials problem, so don't report it as one
          throw new Error("LoginUnavailable");
        }

        // Thrown so the login page can tell this apart from a wrong password
        throw new Error("TooManyAttempts");
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user, trigger }) {
      if (user) {
        token.id = user._id;
        token.role = user.role;
        token.email = user.email;
        token.name = user.name;
        token.avatar = user.avatar?.url || null;
      }

      // The profile page calls update() after a change, so the navbar shows
      // the new picture without logging in again. Read from the database,
      // never from what the browser sent.
      if (trigger === "update" && token.id) {
        try {
          await connectDB();
          const fresh = await User.findById(token.id).select("name avatar").lean();
          if (fresh) {
            token.name = fresh.name;
            token.avatar = fresh.avatar?.url || null;
          }
        } catch (e) {
          console.error("Session refresh failed:", e.message);
        }
      }

      return token;
    },

    async session({ session, token }) {
      session.user = session.user || {};
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.email = token.email;
      session.user.avatar = token.avatar || null;

      return session;
    },

    async signIn({}) {
      return true;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
  },
};
