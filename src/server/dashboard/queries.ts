import "server-only";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";

export type AdminDashboard = {
  publishedCount: number;
  draftCount: number;
  pendingAcks: number;
  acknowledgedRate: number; // 0..1
  audienceCount: number;
  compliance: Array<{
    policyId: string;
    title: string;
    readCount: number;
    coverage: number; // 0..1
  }>;
  recentAcks: Array<{
    userName: string;
    policyTitle: string;
    acknowledgedAt: Date;
  }>;
};

/** Agrégations RH pour l'admin, scopées au tenant. */
export async function getAdminDashboard(): Promise<AdminDashboard> {
  const { companyId } = await getTenantContext();

  const [publishedCount, draftCount, audienceCount, published] =
    await Promise.all([
      db.policy.count({ where: { companyId, status: "PUBLISHED" } }),
      db.policy.count({ where: { companyId, status: "DRAFT" } }),
      db.user.count({ where: { companyId, role: "EMPLOYEE" } }),
      db.policy.findMany({
        where: { companyId, status: "PUBLISHED" },
        select: { id: true, title: true, currentVersion: true },
        orderBy: { publishDate: "desc" },
      }),
    ]);

  const policyIds = published.map((p) => p.id);
  const versions = policyIds.length
    ? await db.policyVersion.findMany({
        where: { policyId: { in: policyIds } },
        select: { id: true, policyId: true, version: true },
      })
    : [];

  // policyId -> id de la version courante
  const currentVersionId = new Map<string, string>();
  for (const p of published) {
    const v = versions.find(
      (x) => x.policyId === p.id && x.version === p.currentVersion,
    );
    if (v) currentVersionId.set(p.id, v.id);
  }
  const currentIds = [...currentVersionId.values()];

  const ackGroups = currentIds.length
    ? await db.policyAcknowledgement.groupBy({
        by: ["policyVersionId"],
        where: { companyId, policyVersionId: { in: currentIds } },
        _count: { _all: true },
      })
    : [];
  const readByVersion = new Map<string, number>();
  for (const g of ackGroups) {
    readByVersion.set(g.policyVersionId, g._count._all);
  }

  const compliance = published.map((p) => {
    const vId = currentVersionId.get(p.id);
    const readCount = vId ? (readByVersion.get(vId) ?? 0) : 0;
    return {
      policyId: p.id,
      title: p.title,
      readCount,
      coverage: audienceCount > 0 ? readCount / audienceCount : 0,
    };
  });

  const totalReads = compliance.reduce((s, c) => s + c.readCount, 0);
  const totalExpected = audienceCount * publishedCount;
  const pendingAcks = Math.max(0, totalExpected - totalReads);
  const acknowledgedRate = totalExpected > 0 ? totalReads / totalExpected : 0;

  const recentAcksRaw = await db.policyAcknowledgement.findMany({
    where: { companyId },
    orderBy: { acknowledgedAt: "desc" },
    take: 8,
    select: {
      acknowledgedAt: true,
      user: { select: { name: true, email: true } },
      policy: { select: { title: true } },
    },
  });
  const recentAcks = recentAcksRaw.map((a) => ({
    userName: a.user.name || a.user.email,
    policyTitle: a.policy.title,
    acknowledgedAt: a.acknowledgedAt,
  }));

  return {
    publishedCount,
    draftCount,
    pendingAcks,
    acknowledgedRate,
    audienceCount,
    compliance,
    recentAcks,
  };
}

export type EmployeeDashboard = {
  toRead: Array<{ id: string; title: string; categoryName: string | null }>;
  publishedCount: number;
};

/** Vue employé : politiques publiées non encore lues (version courante). */
export async function getEmployeeDashboard(): Promise<EmployeeDashboard> {
  const { companyId, userId } = await getTenantContext();

  const published = await db.policy.findMany({
    where: { companyId, status: "PUBLISHED" },
    select: {
      id: true,
      title: true,
      currentVersion: true,
      category: { select: { name: true } },
    },
    orderBy: { publishDate: "desc" },
  });

  const ids = published.map((p) => p.id);
  const acks = ids.length
    ? await db.policyAcknowledgement.findMany({
        where: { companyId, userId, policyId: { in: ids } },
        select: { policyId: true, policyVersion: { select: { version: true } } },
      })
    : [];
  const ackedCurrent = new Set(
    acks
      .filter((a) =>
        published.find(
          (p) => p.id === a.policyId && p.currentVersion === a.policyVersion.version,
        ),
      )
      .map((a) => a.policyId),
  );

  const toRead = published
    .filter((p) => !ackedCurrent.has(p.id))
    .map((p) => ({
      id: p.id,
      title: p.title,
      categoryName: p.category?.name ?? null,
    }));

  return { toRead, publishedCount: published.length };
}
