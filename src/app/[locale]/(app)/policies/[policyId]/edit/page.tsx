import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/authz";
import { listCategories, getPolicyForEdit } from "@/server/policies/queries";
import { updatePolicy } from "@/server/policies/actions";
import { PolicyForm } from "@/components/policies/PolicyForm";

export default async function EditPolicyPage({
  params,
}: {
  params: Promise<{ locale: string; policyId: string }>;
}) {
  const { locale, policyId } = await params;
  setRequestLocale(locale);
  await requireAdminPage();

  const t = await getTranslations("policies.form");
  const [data, categories] = await Promise.all([
    getPolicyForEdit(policyId),
    listCategories(),
  ]);
  if (!data) notFound();

  const isPublished = data.policy.status !== "DRAFT";
  // Lie l'id de la politique à l'action (signature attendue par useActionState).
  const action = updatePolicy.bind(null, policyId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t("editTitle")}</h1>
      <PolicyForm
        action={action}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        defaults={{
          title: data.policy.title,
          body: data.body,
          categoryId: data.policy.categoryId,
        }}
        submitLabel={t("editTitle")}
        showVersionNotice={isPublished}
      />
    </div>
  );
}
