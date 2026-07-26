"use client";

import { useActionState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { authenticate, type LoginState } from "@/server/auth/actions";
import { Button, Input, Label } from "@/components/ui";

export function LoginForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    authenticate,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />

      <div>
        <Label htmlFor="companySlug">{t("companySlug")}</Label>
        <Input
          id="companySlug"
          name="companySlug"
          autoComplete="organization"
          required
          className="mt-1"
        />
        <p className="mt-1 text-xs text-gray-500">{t("companySlugHint")}</p>
      </div>

      <div>
        <Label htmlFor="email">{t("email")}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="mt-1"
        />
      </div>

      <div>
        <Label htmlFor="password">{t("password")}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1"
        />
      </div>

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error === "invalid"
            ? t("invalidCredentials")
            : t("genericError")}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t("submit") + "…" : t("submit")}
      </Button>
    </form>
  );
}
