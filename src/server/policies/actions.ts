"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { requireRole } from "@/lib/authz";
import {
  policyInputSchema,
  categoryInputSchema,
  slugify,
} from "@/lib/validation/policy";

const ADMIN_ROLES = ["HR_ADMIN", "SUPER_ADMIN"] as const;

export type FormState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

async function localePrefix() {
  return `/${await getLocale()}`;
}

/* ---------------- Catégories ---------------- */

export async function createCategory(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole([...ADMIN_ROLES]);
  const { companyId } = await getTenantContext();

  const parsed = categoryInputSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { error: "validation" };
  }
  const slug = slugify(parsed.data.name);
  const existing = await db.policyCategory.findFirst({
    where: { companyId, slug },
    select: { id: true },
  });
  if (existing) {
    return { fieldErrors: { name: "Cette catégorie existe déjà." } };
  }
  await db.policyCategory.create({
    data: { companyId, name: parsed.data.name, slug },
  });
  revalidatePath(`${await localePrefix()}/admin/categories`);
  return {};
}

export async function deleteCategory(formData: FormData): Promise<void> {
  await requireRole([...ADMIN_ROLES]);
  const { companyId } = await getTenantContext();
  const id = String(formData.get("id") ?? "");
  // deleteMany avec companyId : impossible de supprimer une catégorie d'un autre tenant.
  await db.policyCategory.deleteMany({ where: { id, companyId } });
  revalidatePath(`${await localePrefix()}/admin/categories`);
}

/* ---------------- Politiques ---------------- */

export async function createPolicy(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole([...ADMIN_ROLES]);
  const { companyId } = await getTenantContext();

  const parsed = policyInputSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    categoryId: formData.get("categoryId"),
  });
  if (!parsed.success) {
    return { error: "validation" };
  }
  const { title, body, categoryId } = parsed.data;
  const categoryOk = await ensureCategory(companyId, categoryId);

  const policy = await db.policy.create({
    data: {
      companyId,
      title,
      categoryId: categoryOk,
      status: "DRAFT",
      currentVersion: 1,
      versions: {
        create: { version: 1, title, body, authorId: session.user.id },
      },
    },
  });
  redirect(`${await localePrefix()}/policies/${policy.id}`);
}

export async function updatePolicy(
  policyId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole([...ADMIN_ROLES]);
  const { companyId } = await getTenantContext();

  const parsed = policyInputSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    categoryId: formData.get("categoryId"),
  });
  if (!parsed.success) return { error: "validation" };
  const { title, body, categoryId } = parsed.data;

  const policy = await db.policy.findFirst({
    where: { id: policyId, companyId },
  });
  if (!policy) return { error: "notFound" };
  const categoryOk = await ensureCategory(companyId, categoryId);

  if (policy.status === "DRAFT") {
    // Brouillon : mise à jour en place de la version courante (pas de nouvelle version).
    await db.$transaction([
      db.policy.update({
        where: { id: policy.id },
        data: { title, categoryId: categoryOk },
      }),
      db.policyVersion.updateMany({
        where: { policyId: policy.id, version: policy.currentVersion },
        data: { title, body },
      }),
    ]);
  } else {
    // Publiée/archivée : créer une NOUVELLE version → invalide les accusés existants.
    const nextVersion = policy.currentVersion + 1;
    await db.$transaction([
      db.policyVersion.create({
        data: {
          policyId: policy.id,
          version: nextVersion,
          title,
          body,
          authorId: session.user.id,
        },
      }),
      db.policy.update({
        where: { id: policy.id },
        data: { title, categoryId: categoryOk, currentVersion: nextVersion },
      }),
    ]);
  }
  redirect(`${await localePrefix()}/policies/${policy.id}`);
}

export async function publishPolicy(formData: FormData): Promise<void> {
  await setStatus(String(formData.get("id") ?? ""), "PUBLISHED");
}

export async function unpublishPolicy(formData: FormData): Promise<void> {
  await setStatus(String(formData.get("id") ?? ""), "DRAFT");
}

export async function archivePolicy(formData: FormData): Promise<void> {
  await setStatus(String(formData.get("id") ?? ""), "ARCHIVED");
}

async function setStatus(
  policyId: string,
  status: "PUBLISHED" | "DRAFT" | "ARCHIVED",
): Promise<void> {
  await requireRole([...ADMIN_ROLES]);
  const { companyId } = await getTenantContext();
  const policy = await db.policy.findFirst({
    where: { id: policyId, companyId },
    select: { id: true, publishDate: true },
  });
  if (!policy) return;
  await db.policy.update({
    where: { id: policy.id },
    data: {
      status,
      // Fixe la date de publication à la première publication seulement.
      publishDate:
        status === "PUBLISHED" && !policy.publishDate
          ? new Date()
          : undefined,
    },
  });
  const prefix = await localePrefix();
  revalidatePath(`${prefix}/policies`);
  revalidatePath(`${prefix}/policies/${policyId}`);
}

/* ---------------- Accusé de lecture ---------------- */

export async function acknowledgePolicy(formData: FormData): Promise<void> {
  const { companyId, userId } = await getTenantContext();
  const policyId = String(formData.get("id") ?? "");

  const policy = await db.policy.findFirst({
    where: { id: policyId, companyId, status: "PUBLISHED" },
    select: { id: true, currentVersion: true },
  });
  if (!policy) return;
  const version = await db.policyVersion.findFirst({
    where: { policyId: policy.id, version: policy.currentVersion },
    select: { id: true },
  });
  if (!version) return;

  // Idempotent : l'unicité (userId, policyVersionId) empêche les doublons.
  await db.policyAcknowledgement.upsert({
    where: {
      userId_policyVersionId: { userId, policyVersionId: version.id },
    },
    create: {
      companyId,
      policyId: policy.id,
      policyVersionId: version.id,
      userId,
    },
    update: {},
  });
  const prefix = await localePrefix();
  revalidatePath(`${prefix}/policies`);
  revalidatePath(`${prefix}/policies/${policyId}`);
  revalidatePath(`${prefix}/dashboard`);
}

/* ---------------- Helpers ---------------- */

/** Vérifie que la catégorie appartient bien au tenant, sinon retourne null. */
async function ensureCategory(
  companyId: string,
  categoryId?: string,
): Promise<string | null> {
  if (!categoryId) return null;
  const cat = await db.policyCategory.findFirst({
    where: { id: categoryId, companyId },
    select: { id: true },
  });
  return cat?.id ?? null;
}
