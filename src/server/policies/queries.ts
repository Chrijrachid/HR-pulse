import "server-only";
import type { PolicyStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { isHrAdmin } from "@/lib/authz";
import { deriveAckState, type AckState } from "@/lib/ackState";

export type { AckState };

export type PolicyListItem = {
  id: string;
  title: string;
  status: PolicyStatus;
  categoryName: string | null;
  currentVersion: number;
  updatedAt: Date;
  publishDate: Date | null;
  ackState: AckState;
};

export type PolicyListFilters = {
  search?: string;
  categoryId?: string;
  status?: PolicyStatus;
};

/** Liste des politiques scopée au tenant. Les employés ne voient que PUBLISHED. */
export async function listPolicies(
  filters: PolicyListFilters = {},
): Promise<PolicyListItem[]> {
  const { companyId, userId, role } = await getTenantContext();
  const admin = isHrAdmin(role);

  const policies = await db.policy.findMany({
    where: {
      companyId,
      // Un employé ne voit jamais les brouillons/archives, quel que soit le filtre.
      status: admin ? filters.status : "PUBLISHED",
      categoryId: filters.categoryId ?? undefined,
      title: filters.search
        ? { contains: filters.search, mode: "insensitive" }
        : undefined,
    },
    include: { category: { select: { name: true } } },
    orderBy: [{ publishDate: "desc" }, { updatedAt: "desc" }],
  });

  const ids = policies.map((p) => p.id);
  const acks = ids.length
    ? await db.policyAcknowledgement.findMany({
        where: { companyId, userId, policyId: { in: ids } },
        select: { policyId: true, policyVersion: { select: { version: true } } },
      })
    : [];

  const acksByPolicy = new Map<string, Set<number>>();
  for (const a of acks) {
    const set = acksByPolicy.get(a.policyId) ?? new Set<number>();
    set.add(a.policyVersion.version);
    acksByPolicy.set(a.policyId, set);
  }

  return policies.map((p) => {
    const acked = acksByPolicy.get(p.id) ?? new Set<number>();
    const ackState = deriveAckState(p.currentVersion, acked);
    return {
      id: p.id,
      title: p.title,
      status: p.status,
      categoryName: p.category?.name ?? null,
      currentVersion: p.currentVersion,
      updatedAt: p.updatedAt,
      publishDate: p.publishDate,
      ackState,
    };
  });
}

export type PolicyDetail = {
  id: string;
  title: string;
  status: PolicyStatus;
  categoryName: string | null;
  currentVersion: number;
  publishDate: Date | null;
  updatedAt: Date;
  body: string;
  currentVersionId: string;
  ackState: AckState;
  acknowledgedAt: Date | null;
  canManage: boolean;
  // Métriques réservées aux admins.
  ackCount: number | null;
  audienceCount: number | null;
};

/** Détail d'une politique + état d'accusé de l'utilisateur courant. Scopé au tenant. */
export async function getPolicyDetail(
  policyId: string,
): Promise<PolicyDetail | null> {
  const { companyId, userId, role } = await getTenantContext();
  const admin = isHrAdmin(role);

  // findFirst (jamais findUnique) pour toujours ANDer companyId.
  const policy = await db.policy.findFirst({
    where: { id: policyId, companyId },
    include: { category: { select: { name: true } } },
  });
  if (!policy) return null;
  // Un employé ne peut pas ouvrir un brouillon/archive.
  if (!admin && policy.status !== "PUBLISHED") return null;

  const currentVersion = await db.policyVersion.findFirst({
    where: { policyId: policy.id, version: policy.currentVersion },
  });
  if (!currentVersion) return null;

  const myAcks = await db.policyAcknowledgement.findMany({
    where: { companyId, userId, policyId: policy.id },
    select: { acknowledgedAt: true, policyVersion: { select: { version: true } } },
  });
  const currentAck = myAcks.find(
    (a) => a.policyVersion.version === policy.currentVersion,
  );
  const ackState = deriveAckState(
    policy.currentVersion,
    myAcks.map((a) => a.policyVersion.version),
  );

  let ackCount: number | null = null;
  let audienceCount: number | null = null;
  if (admin) {
    ackCount = await db.policyAcknowledgement.count({
      where: { companyId, policyVersionId: currentVersion.id },
    });
    audienceCount = await db.user.count({
      where: { companyId, role: "EMPLOYEE" },
    });
  }

  return {
    id: policy.id,
    title: policy.title,
    status: policy.status,
    categoryName: policy.category?.name ?? null,
    currentVersion: policy.currentVersion,
    publishDate: policy.publishDate,
    updatedAt: policy.updatedAt,
    body: currentVersion.body,
    currentVersionId: currentVersion.id,
    ackState,
    acknowledgedAt: currentAck?.acknowledgedAt ?? null,
    canManage: admin,
    ackCount,
    audienceCount,
  };
}

/** Politique + version courante, pour préremplir le formulaire d'édition (admin). */
export async function getPolicyForEdit(policyId: string) {
  const { companyId } = await getTenantContext();
  const policy = await db.policy.findFirst({
    where: { id: policyId, companyId },
  });
  if (!policy) return null;
  const version = await db.policyVersion.findFirst({
    where: { policyId: policy.id, version: policy.currentVersion },
  });
  return { policy, body: version?.body ?? "" };
}

/** Catégories du tenant (filtres + formulaires). */
export async function listCategories() {
  const { companyId } = await getTenantContext();
  return db.policyCategory.findMany({
    where: { companyId },
    orderBy: { name: "asc" },
    include: { _count: { select: { policies: true } } },
  });
}
