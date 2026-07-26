import { setRequestLocale, getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth/auth";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Déjà connecté → vers le tableau de bord.
  const session = await auth();
  if (session?.user) redirect(`/${locale}/dashboard`);

  const t = await getTranslations("auth");
  const tApp = await getTranslations("app");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-indigo-600">
            {tApp("name")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">{tApp("tagline")}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">
            {t("loginTitle")}
          </h2>
          <p className="mb-6 mt-1 text-sm text-gray-500">{t("loginSubtitle")}</p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
