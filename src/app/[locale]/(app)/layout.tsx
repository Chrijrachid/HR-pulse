import { setRequestLocale, getTranslations } from "next-intl/server";
import { requireSession, isHrAdmin } from "@/lib/authz";
import { Nav } from "@/components/app/Nav";
import { SignOutButton } from "@/components/app/SignOutButton";

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await requireSession();
  const t = await getTranslations("nav");
  const tApp = await getTranslations("app");
  const admin = isHrAdmin(session.user.role);

  const items = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/policies", label: t("policies") },
    ...(admin ? [{ href: "/admin/categories", label: t("categories") }] : []),
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-gray-200 bg-white p-4 md:flex">
        <div className="mb-6 px-2">
          <p className="text-lg font-bold text-indigo-600">{tApp("name")}</p>
        </div>
        <Nav items={items} />
        <div className="mt-auto border-t border-gray-200 pt-3">
          <p className="px-3 pb-2 text-xs text-gray-500">
            {session.user.name || session.user.email}
          </p>
          <SignOutButton />
        </div>
      </aside>

      <div className="flex-1">
        {/* En-tête mobile */}
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 md:hidden">
          <p className="text-base font-bold text-indigo-600">{tApp("name")}</p>
          <SignOutButton />
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
