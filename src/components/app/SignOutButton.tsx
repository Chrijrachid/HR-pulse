"use client";

import { useLocale, useTranslations } from "next-intl";
import { signOutAction } from "@/server/auth/actions";

export function SignOutButton() {
  const t = useTranslations("nav");
  const locale = useLocale();
  return (
    <form action={signOutAction}>
      <input type="hidden" name="locale" value={locale} />
      <button
        type="submit"
        className="w-full rounded-md px-3 py-2 text-left text-sm font-medium text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
      >
        {t("signOut")}
      </button>
    </form>
  );
}
