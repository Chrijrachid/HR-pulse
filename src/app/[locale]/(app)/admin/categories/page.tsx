import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdminPage } from "@/lib/authz";
import { listCategories } from "@/server/policies/queries";
import { CategoryManager } from "@/components/policies/CategoryManager";

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdminPage();

  const t = await getTranslations("categories");
  const categories = await listCategories();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-500">{t("subtitle")}</p>
      </div>
      <CategoryManager
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          policyCount: c._count.policies,
        }))}
      />
    </div>
  );
}
