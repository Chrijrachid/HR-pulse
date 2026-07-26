export type AckState = "acknowledged" | "pending" | "pendingNewVersion";

/**
 * Dérive l'état d'accusé de lecture d'un utilisateur pour une politique.
 * Fonction pure (testable) partagée par la liste et le détail.
 *
 * - acknowledged      : l'utilisateur a accusé la version courante
 * - pendingNewVersion : il a accusé une version antérieure mais pas la courante
 * - pending           : aucun accusé
 */
export function deriveAckState(
  currentVersion: number,
  acknowledgedVersions: ReadonlySet<number> | ReadonlyArray<number>,
): AckState {
  const set =
    acknowledgedVersions instanceof Set
      ? acknowledgedVersions
      : new Set(acknowledgedVersions);
  if (set.has(currentVersion)) return "acknowledged";
  if (set.size > 0) return "pendingNewVersion";
  return "pending";
}
