import "server-only";
import { redirect, notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import type { Role } from "@prisma/client";
import { auth } from "@/auth/auth";
import type { Session } from "next-auth";

/** Session non nulle garantie ; redirige vers /{locale}/login sinon. */
export async function requireSession(): Promise<Session> {
  const session = await auth();
  if (!session?.user) {
    const locale = await getLocale();
    redirect(`/${locale}/login`);
  }
  return session;
}

/**
 * Garantit que l'utilisateur possède l'un des rôles requis.
 * Ré-appliquée côté serveur (layouts ET Server Actions) : on ne fait jamais
 * confiance au client pour masquer un bouton.
 */
export async function requireRole(
  roles: Role | Role[],
): Promise<Session> {
  const session = await requireSession();
  const allowed = Array.isArray(roles) ? roles : [roles];
  const role = session.user.role;
  if (!role || !allowed.includes(role)) {
    // 403 : on renvoie une erreur qui remonte en page d'erreur / rejette l'action.
    throw new Error("FORBIDDEN");
  }
  return session;
}

export function isHrAdmin(role: Role | undefined | null): boolean {
  return role === "HR_ADMIN" || role === "SUPER_ADMIN";
}

/**
 * Garde de rôle pour les PAGES : renvoie 404 (au lieu d'une erreur 500) si
 * l'utilisateur n'est pas admin. À utiliser dans les Server Components ;
 * pour les Server Actions, préférer requireRole (qui lève FORBIDDEN).
 */
export async function requireAdminPage(): Promise<Session> {
  const session = await requireSession();
  if (!isHrAdmin(session.user.role)) notFound();
  return session;
}
