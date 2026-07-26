import NextAuth from "next-auth";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth/auth.config";
import { routing } from "@/i18n/routing";

const { auth } = NextAuth(authConfig);
const intlMiddleware = createMiddleware(routing);

const LOCALE_RE = new RegExp(`^/(${routing.locales.join("|")})`);
const PUBLIC_RE = new RegExp(`^/(${routing.locales.join("|")})/login`);

export default auth((req) => {
  const { pathname } = req.nextUrl;

  const isPublic = PUBLIC_RE.test(pathname);
  const isAuthed = !!req.auth;

  // Non connecté sur une page protégée → redirection vers /{locale}/login.
  if (!isAuthed && !isPublic) {
    const localeMatch = pathname.match(LOCALE_RE);
    const locale = localeMatch?.[1] ?? routing.defaultLocale;
    const url = new URL(`/${locale}/login`, req.nextUrl);
    return NextResponse.redirect(url);
  }

  // Sinon, next-intl gère la locale (préfixe, redirection racine, etc.).
  return intlMiddleware(req);
});

export const config = {
  // Ignore l'API, les internes Next et les fichiers avec extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
