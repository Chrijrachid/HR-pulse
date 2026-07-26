import "server-only";
import type { Role } from "@prisma/client";
import { requireSession } from "./authz";

export { tenantWhere } from "./tenantScope";

export type TenantContext = {
  companyId: string;
  userId: string;
  role: Role;
};

/**
 * Contexte tenant de la requête courante. `companyId` provient UNIQUEMENT de
 * la session (jamais d'un champ de formulaire ni d'un paramètre d'URL), ce qui
 * empêche structurellement l'accès aux données d'un autre tenant.
 * Lève une erreur pour un compte sans entreprise (ex. SUPER_ADMIN pur), qui
 * n'a pas sa place dans les écrans scopés à une entreprise.
 */
export async function getTenantContext(): Promise<TenantContext> {
  const session = await requireSession();
  const { id, companyId, role } = session.user;
  if (!companyId) {
    throw new Error("NO_TENANT");
  }
  return { companyId, userId: id, role: role ?? "EMPLOYEE" };
}
