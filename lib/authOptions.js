import CredentialsProvider from "next-auth/providers/credentials";
import User from "../models/User";
import bcrypt from "bcrypt";
import connectDB from "./connectDB";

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

      async authorize(credentials) {
        // Reject objects, which could be used as query operators
        if (
          typeof credentials?.email !== "string" ||
          typeof credentials?.password !== "string"
        ) {
          return null;
        }

        try {
          await connectDB();
          const user = await User.findOne({ email: credentials.email }).lean();
          if (!user) {
            throw new Error("Invalid Email, Please Check and try again.");
          }

          const match = await bcrypt.compare(
            credentials.password,
            user.password
          );

          if (!match) {
            throw new Error("Invalid Password, Please check and try again.");
          }

          const { password, ...userWithOutPassword } = user;

          return userWithOutPassword;
        } catch (e) {
          console.error(e.message);
        }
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
