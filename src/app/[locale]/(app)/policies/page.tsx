import { getTranslations, getFormatter, setRequestLocale } from "next-intl/server";
import type { PolicyStatus } from "@prisma/client";
import { Link } from "@/i18n/navigation";
import { getTenantContext } from "@/lib/tenant";
import { isHrAdmin } from "@/lib/authz";
import {
  listPolicies,
  listCategories,
  type PolicyListFilters,
} from "@/server/policies/queries";
import { PolicyFilters } from "@/components/policies/PolicyFilters";
import { StatusBadge, AckStateBadge } from "@/components/policies/badges";
import { Button, EmptyState } from "@/components/ui";

export default async function PoliciesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;

  const { role } = await getTenantContext();
  const admin = isHrAdmin(role);
  const t = await getTranslations("policies");
  const format = await getFormatter();

  const filters: PolicyListFilters = {
    search: typeof sp.q === "string" ? sp.q : undefined,
    categoryId: typeof sp.category === "string" ? sp.category : undefined,
    status:
      admin && typeof sp.status === "string"
        ? (sp.status as PolicyStatus)
        : undefined,
  };

  const [policies, categories] = await Promise.all([
    listPolicies(filters),
    listCategories(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("listSubtitle")}</p>
        </div>
        {admin && (
          <Link href="/policies/new">
            <Button>{t("newPolicy")}</Button>
          </Link>
        )}
      </div>

      <PolicyFilters
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        showStatus={admin}
      />

      {policies.length === 0 ? (
        <EmptyState>
          {filters.search || filters.categoryId
            ? t("noResults")
            : t("empty")}
        </EmptyState>
      ) : (
        <ul className="divide-y divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white">
          {policies.map((p) => (
            <li key={p.id}>
              <Link
                href={`/policies/${p.id}`}
                className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-gray-50"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate font-medium text-gray-900">
                      {p.title}
                    </p>
                    {admin && <StatusBadge status={p.status} />}
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    {p.categoryName ?? "—"}
                    {p.publishDate
                      ? ` · ${t("detail.publishedOn", {
                          date: format.dateTime(p.publishDate, {
                            dateStyle: "medium",
                          }),
                        })}`
                      : ""}
                  </p>
                </div>
                <AckStateBadge state={p.ackState} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
