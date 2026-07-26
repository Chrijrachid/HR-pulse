import { getTranslations, getFormatter, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getTenantContext } from "@/lib/tenant";
import { isHrAdmin } from "@/lib/authz";
import {
  getAdminDashboard,
  getEmployeeDashboard,
} from "@/server/dashboard/queries";
import { requireSession } from "@/lib/authz";
import { KpiCard, CoverageBar } from "@/components/dashboard/KpiCard";
import { Button, Card, EmptyState } from "@/components/ui";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await requireSession();
  const { role } = await getTenantContext();
  const t = await getTranslations("dashboard");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {t("welcome", { name: session.user.name || session.user.email || "" })}
        </p>
      </div>
      {isHrAdmin(role) ? <AdminView /> : <EmployeeView />}
    </div>
  );
}

async function AdminView() {
  const t = await getTranslations("dashboard");
  const format = await getFormatter();
  const data = await getAdminDashboard();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label={t("kpi.publishedPolicies")} value={data.publishedCount} />
        <KpiCard label={t("kpi.draftPolicies")} value={data.draftCount} />
        <KpiCard label={t("kpi.pendingAcks")} value={data.pendingAcks} />
        <KpiCard
          label={t("kpi.acknowledgedRate")}
          value={format.number(data.acknowledgedRate, { style: "percent" })}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            {t("admin.compliance")}
          </h2>
          {data.compliance.length === 0 ? (
            <EmptyState>{t("admin.noActivity")}</EmptyState>
          ) : (
            <ul className="space-y-4">
              {data.compliance.map((c) => (
                <li key={c.policyId}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                    <Link
                      href={`/policies/${c.policyId}`}
                      className="truncate font-medium text-gray-900 hover:text-indigo-600"
                    >
                      {c.title}
                    </Link>
                    <span className="shrink-0 text-xs text-gray-500">
                      {c.readCount}/{data.audienceCount}
                    </span>
                  </div>
                  <CoverageBar value={c.coverage} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold text-gray-900">
            {t("admin.recentActivity")}
          </h2>
          {data.recentAcks.length === 0 ? (
            <EmptyState>{t("admin.noActivity")}</EmptyState>
          ) : (
            <ul className="space-y-3">
              {data.recentAcks.map((a, i) => (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  <div>
                    <p className="text-gray-700">
                      {t("admin.acknowledgedBy", {
                        name: a.userName,
                        title: a.policyTitle,
                      })}
                    </p>
                    <p className="text-xs text-gray-400">
                      {format.dateTime(a.acknowledgedAt, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

async function EmployeeView() {
  const t = await getTranslations("dashboard");
  const data = await getEmployeeDashboard();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KpiCard label={t("kpi.publishedPolicies")} value={data.publishedCount} />
        <KpiCard label={t("employee.toRead")} value={data.toRead.length} />
      </div>

      <Card>
        <h2 className="mb-4 text-base font-semibold text-gray-900">
          {t("employee.toRead")}
        </h2>
        {data.toRead.length === 0 ? (
          <EmptyState>{t("employee.allRead")}</EmptyState>
        ) : (
          <ul className="divide-y divide-gray-200">
            {data.toRead.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-gray-900">{p.title}</p>
                  <p className="text-xs text-gray-500">{p.categoryName ?? "—"}</p>
                </div>
                <Link href={`/policies/${p.id}`}>
                  <Button variant="secondary">{t("employee.readNow")}</Button>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
