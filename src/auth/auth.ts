import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import { verifyPassword } from "./password";
import { authConfig } from "./auth.config";
import { loginSchema } from "@/lib/validation/auth";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        companySlug: {},
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { companySlug, email, password } = parsed.data;

        // Résout l'entreprise (tenant) puis l'utilisateur scopé à cette entreprise.
        const company = await db.company.findUnique({
          where: { slug: companySlug.toLowerCase() },
          select: { id: true },
        });
        if (!company) return null;

        const user = await db.user.findUnique({
          where: {
            companyId_email: { companyId: company.id, email: email.toLowerCase() },
          },
        });
        if (!user) return null;

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          companyId: user.companyId,
        };
      },
    }),
  ],
});
