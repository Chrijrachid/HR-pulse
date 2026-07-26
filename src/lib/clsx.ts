/** Petit utilitaire de concaténation de classes conditionnelles (sans dépendance). */
export function clsx(
  ...parts: Array<string | undefined | false | null>
): string {
  return parts.filter(Boolean).join(" ");
}
