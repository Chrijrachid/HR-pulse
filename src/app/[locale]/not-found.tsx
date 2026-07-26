import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
  const t = await getTranslations("errors");
  const tNav = await getTranslations("nav");
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-5xl font-bold text-indigo-600">404</p>
      <p className="text-gray-600">{t("notFound")}</p>
      <Link
        href="/dashboard"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        {tNav("dashboard")}
      </Link>
    </main>
  );
}
