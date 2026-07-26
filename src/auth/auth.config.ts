import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

/**
 * Config Auth.js « edge-safe » : ni Prisma ni bcrypt ici, afin d'être
 * importable par le middleware (runtime edge). Les providers avec accès DB
 * sont ajoutés dans auth.ts (runtime Node).
 * Les claims tenant (companyId + role) transitent par le JWT.
 */
export const authConfig = {
  pages: { signIn: "/login" },
  session: { strategy: "jwt" },
  trustHost: true,
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      // `user` n'est présent qu'au moment de la connexion.
      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.companyId = user.companyId ?? null;
      }
      return token;
    },
    session({ session, token }) {
      // JWT étend Record<string, unknown> → on caste explicitement à la lecture.
      if (session.user) {
        session.user.id = (token.id as string) ?? token.sub ?? "";
        session.user.role = token.role as Role | undefined;
        session.user.companyId = (token.companyId as string | null) ?? null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
