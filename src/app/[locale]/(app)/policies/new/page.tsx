import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdminPage } from "@/lib/authz";
import { listCategories } from "@/server/policies/queries";
import { createPolicy } from "@/server/policies/actions";
import { PolicyForm } from "@/components/policies/PolicyForm";

export default async function NewPolicyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdminPage();

  const t = await getTranslations("policies.form");
  const categories = await listCategories();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t("createTitle")}</h1>
      <PolicyForm
        action={createPolicy}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        submitLabel={t("saveDraft")}
      />
    </div>
  );
}
