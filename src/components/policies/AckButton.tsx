"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui";
import { acknowledgePolicy } from "@/server/policies/actions";
import type { AckState } from "@/server/policies/queries";

export function AckButton({
  policyId,
  ackState,
  acknowledgedAt,
}: {
  policyId: string;
  ackState: AckState;
  acknowledgedAt: string | null;
}) {
  const t = useTranslations("policies.detail");
  const format = useFormatter();

  if (ackState === "acknowledged" && acknowledgedAt) {
    return (
      <p className="rounded-md bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
        {t("acknowledged", {
          date: format.dateTime(new Date(acknowledgedAt), {
            dateStyle: "long",
            timeStyle: "short",
          }),
        })}
      </p>
    );
  }

  return (
    <form action={acknowledgePolicy}>
      <input type="hidden" name="id" value={policyId} />
      <Button type="submit">{t("acknowledge")}</Button>
    </form>
  );
}
