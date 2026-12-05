import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import connectDB from "./connectDB";
import findUserByEmail from "./findUserByEmail";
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

          const ip = getClientIp((name) => req?.headers?.[name]);
          const accountKey = limitKey(
            "login",
            ip,
            normalizeEmail(credentials.email)
          );
          const ipKey = limitKey("login", ip);

          // Count the attempt before checking the password
          allowed =
            (await takeAttempt(accountKey, LIMITS.loginPerAccount)) &&
            (await takeAttempt(ipKey, LIMITS.loginPerIp));

          if (allowed) {
            const user = await findUserByEmail(credentials.email);
            const match = await bcrypt.compare(
              credentials.password,
              user?.password || (await dummyHash)
            );
            if (!user || !match) return null;

            // Only failed attempts count
            await clearAttempts(accountKey);
            await refundAttempt(ipKey);

            const { password, ...userWithOutPassword } = user;
            return userWithOutPassword;
          }
        } catch (e) {
          console.error("Login failed:", e.message);
          return null;
        }

        // Thrown so the login page can tell this apart from a wrong password
        throw new Error("TooManyAttempts");
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user._id;
        token.role = user.role;
        token.email = user.email;
        token.name = user.name;
      }

      return token;
    },

    async session({ session, token }) {
      session.user = session.user || {};
      session.user.id = token.id;
      session.user.role = token.role;
      session.user.email = token.email;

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
