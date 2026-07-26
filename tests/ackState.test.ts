import { describe, it, expect } from "vitest";
import { deriveAckState } from "@/lib/ackState";

describe("deriveAckState (accusé de lecture par version)", () => {
  it("pending quand aucun accusé", () => {
    expect(deriveAckState(1, [])).toBe("pending");
  });

  it("acknowledged quand la version courante est accusée", () => {
    expect(deriveAckState(2, [1, 2])).toBe("acknowledged");
  });

  it("pendingNewVersion quand seule une version antérieure est accusée", () => {
    // Republier (v2) après un accusé sur v1 → l'utilisateur doit relire.
    expect(deriveAckState(2, [1])).toBe("pendingNewVersion");
  });

  it("accepte un Set comme une liste", () => {
    expect(deriveAckState(3, new Set([3]))).toBe("acknowledged");
    expect(deriveAckState(3, new Set([1, 2]))).toBe("pendingNewVersion");
  });
});
