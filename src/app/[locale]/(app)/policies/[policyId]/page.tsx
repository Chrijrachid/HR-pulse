import { getTranslations, getFormatter, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getPolicyDetail } from "@/server/policies/queries";
import {
  publishPolicy,
  unpublishPolicy,
  archivePolicy,
} from "@/server/policies/actions";
import { Markdown } from "@/components/policies/Markdown";
import { AckButton } from "@/components/policies/AckButton";
import { StatusBadge } from "@/components/policies/badges";
import { Button, Card } from "@/components/ui";

export default async function PolicyDetailPage({
  params,
}: {
  params: Promise<{ locale: string; policyId: string }>;
}) {
  const { locale, policyId } = await params;
  setRequestLocale(locale);

  const policy = await getPolicyDetail(policyId);
  if (!policy) notFound();

  const t = await getTranslations("policies");
  const tForm = await getTranslations("policies.form");
  const format = await getFormatter();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/policies"
          className="text-sm text-indigo-600 hover:underline"
        >
          ← {t("title")}
        </Link>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">{policy.title}</h1>
            {policy.canManage && <StatusBadge status={policy.status} />}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            {policy.categoryName ?? "—"}
            {" · "}
            {t("version")} {policy.currentVersion}
            {policy.publishDate
              ? ` · ${t("detail.publishedOn", {
                  date: format.dateTime(policy.publishDate, {
                    dateStyle: "long",
                  }),
                })}`
              : ""}
          </p>
        </div>
        {policy.canManage && (
          <Link href={`/policies/${policy.id}/edit`}>
            <Button variant="secondary">{tForm("editTitle")}</Button>
          </Link>
        )}
      </div>

      {policy.status === "DRAFT" && policy.canManage && (
        <p className="rounded-md bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("detail.draftNotice")}
        </p>
      )}
      {policy.status === "ARCHIVED" && (
        <p className="rounded-md bg-gray-100 px-4 py-3 text-sm text-gray-600">
          {t("detail.archivedNotice")}
        </p>
      )}

      <Card>
        <Markdown>{policy.body}</Markdown>
      </Card>

      {/* Accusé de lecture — uniquement pour une politique publiée. */}
      {policy.status === "PUBLISHED" && (
        <AckButton
          policyId={policy.id}
          ackState={policy.ackState}
          acknowledgedAt={policy.acknowledgedAt?.toISOString() ?? null}
        />
      )}

      {/* Panneau d'administration */}
      {policy.canManage && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            {policy.status !== "PUBLISHED" && (
              <form action={publishPolicy}>
                <input type="hidden" name="id" value={policy.id} />
                <Button type="submit">{tForm("publish")}</Button>
              </form>
            )}
            {policy.status === "PUBLISHED" && (
              <form action={unpublishPolicy}>
                <input type="hidden" name="id" value={policy.id} />
                <Button type="submit" variant="secondary">
                  {tForm("unpublish")}
                </Button>
              </form>
            )}
            {policy.status !== "ARCHIVED" && (
              <form action={archivePolicy}>
                <input type="hidden" name="id" value={policy.id} />
                <Button type="submit" variant="ghost">
                  {tForm("archive")}
                </Button>
              </form>
            )}
          </div>
          {policy.ackCount !== null && policy.audienceCount !== null && (
            <p className="text-sm text-gray-600">
              {t("detail.acknowledgedCount", { count: policy.ackCount })}
              {policy.audienceCount > 0 &&
                ` / ${policy.audienceCount} ${
                  policy.audienceCount > 1 ? "employés" : "employé"
                }`}
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
