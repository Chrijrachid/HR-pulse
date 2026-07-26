"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth/auth";
import { routing } from "@/i18n/routing";

export type LoginState = { error?: "invalid" | "generic" };

/**
 * Server Action de connexion. Retourne un état d'erreur affichable, ou
 * redirige vers le tableau de bord en cas de succès.
 */
export async function authenticate(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const localeRaw = String(formData.get("locale") ?? routing.defaultLocale);
  const locale = routing.locales.includes(localeRaw as never)
    ? localeRaw
    : routing.defaultLocale;

  try {
    await signIn("credentials", {
      companySlug: String(formData.get("companySlug") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      redirectTo: `/${locale}/dashboard`,
    });
    return {};
  } catch (error) {
    // signIn signale le succès par une exception de redirection (NEXT_REDIRECT)
    // qui n'est PAS une AuthError : on la relance pour laisser Next rediriger.
    if (error instanceof AuthError) {
      return { error: "invalid" };
    }
    throw error;
  }
}

export async function signOutAction(formData: FormData): Promise<void> {
  const localeRaw = String(formData.get("locale") ?? routing.defaultLocale);
  const locale = routing.locales.includes(localeRaw as never)
    ? localeRaw
    : routing.defaultLocale;
  await signOut({ redirectTo: `/${locale}/login` });
}
