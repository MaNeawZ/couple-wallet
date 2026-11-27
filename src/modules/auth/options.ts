import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import { database } from "@/db";
import { readEnv } from "@/lib/env";

export const authOptions: NextAuthOptions = {
  secret: process.env.AUTH_SECRET,
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID || "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET || "",
      authorization: { params: { prompt: "select_account" } },
    }),
  ],
  session: { strategy: "jwt", maxAge: 7 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async signIn({ account, profile, user }) {
      const env = readEnv();
      const p = profile as {
        email_verified?: boolean;
        sub?: string;
        email?: string;
      };
      if (
        account?.provider !== "google" ||
        !p.email_verified ||
        !p.sub ||
        p.sub !== account.providerAccountId ||
        !p.email ||
        !env.ALLOWED_GOOGLE_EMAILS.includes(p.email.toLowerCase())
      )
        return false;
      const email = p.email.toLowerCase();
      return database.atomic(async (tx) => {
        await tx.query("SELECT pg_advisory_xact_lock(47298301)");
        let {
          rows: [h],
        } = await tx.query(
          "SELECT id FROM households ORDER BY created_at LIMIT 1",
        );
        if (!h)
          h = (
            await tx.query("INSERT INTO households DEFAULT VALUES RETURNING id")
          ).rows[0];
        const {
          rows: [existing],
        } = await tx.query(
          "SELECT * FROM users WHERE google_id=$1 OR email=$2",
          [p.sub, email],
        );
        if (existing)
          return existing.google_id === p.sub && existing.email === email;
        await tx.query(
          "INSERT INTO users(google_id,email,name,image,household_id,slot) VALUES($1,$2,$3,$4,$5,$6)",
          [
            p.sub,
            email,
            user.name || email,
            user.image || null,
            h.id,
            env.ALLOWED_GOOGLE_EMAILS.indexOf(email),
          ],
        );
        return true;
      });
    },
    async jwt({ token, account }) {
      if (account) token.googleId = account.providerAccountId;
      return token;
    },
    async session({ session, token }) {
      const allow = readEnv().ALLOWED_GOOGLE_EMAILS;
      if (
        !session.user?.email ||
        !allow.includes(session.user.email.toLowerCase())
      )
        return { ...session, user: undefined };
      const {
        rows: [u],
      } = await database.query(
        "SELECT id,household_id,nickname,name,color FROM users WHERE google_id=$1 AND email=$2",
        [token.googleId, session.user.email.toLowerCase()],
      );
      if (!u) return { ...session, user: undefined };
      return {
        ...session,
        user: {
          ...session.user,
          id: u.id,
          householdId: u.household_id,
          name: u.nickname || u.name,
          color: u.color,
        },
      };
    },
  },
};
