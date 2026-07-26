"use client";

import { useTranslations } from "next-intl";
import type { PolicyStatus } from "@prisma/client";
import { Badge } from "@/components/ui";
import type { AckState } from "@/server/policies/queries";

const statusTone: Record<PolicyStatus, "green" | "amber" | "gray"> = {
  PUBLISHED: "green",
  DRAFT: "amber",
  ARCHIVED: "gray",
};

export function StatusBadge({ status }: { status: PolicyStatus }) {
  const t = useTranslations("policyStatus");
  return <Badge tone={statusTone[status]}>{t(status)}</Badge>;
}

const ackTone: Record<AckState, "green" | "indigo" | "amber"> = {
  acknowledged: "green",
  pending: "indigo",
  pendingNewVersion: "amber",
};

export function AckStateBadge({ state }: { state: AckState }) {
  const t = useTranslations("policies.readState");
  return <Badge tone={ackTone[state]}>{t(state)}</Badge>;
}
