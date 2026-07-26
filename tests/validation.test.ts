import { describe, it, expect } from "vitest";
import { slugify, policyInputSchema } from "@/lib/validation/policy";

describe("slugify", () => {
  it("retire les accents et normalise les espaces", () => {
    expect(slugify("Congés et absences")).toBe("conges-et-absences");
  });
  it("gère la ponctuation", () => {
    expect(slugify("Protection des données (loi 09-08)")).toBe(
      "protection-des-donnees-loi-09-08",
    );
  });
  it("supprime les tirets en tête et en fin", () => {
    expect(slugify("  Télétravail !  ")).toBe("teletravail");
  });
});

describe("policyInputSchema", () => {
  it("rejette un titre trop court", () => {
    const r = policyInputSchema.safeParse({ title: "a", body: "x" });
    expect(r.success).toBe(false);
  });
  it("transforme categoryId vide en undefined", () => {
    const r = policyInputSchema.safeParse({
      title: "Politique valide",
      body: "Contenu",
      categoryId: "",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.categoryId).toBeUndefined();
  });
});
