/**
 * Fusionne `companyId` dans une clause `where` Prisma. `companyId` est appliqué
 * EN DERNIER : même si l'appelant fournit un companyId, il est écrasé par celui
 * du tenant courant. Fonction pure (sans dépendance serveur) → testable.
 * Invariant de sécurité au cœur de l'isolation multi-tenant.
 */
export function tenantWhere<T extends Record<string, unknown>>(
  companyId: string,
  where?: T,
): T & { companyId: string } {
  return { ...(where as T), companyId };
}
