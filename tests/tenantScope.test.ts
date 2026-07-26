import { describe, it, expect } from "vitest";
import { tenantWhere } from "@/lib/tenantScope";

describe("tenantWhere (isolation multi-tenant)", () => {
  it("injecte companyId dans une clause vide", () => {
    expect(tenantWhere("A")).toEqual({ companyId: "A" });
  });

  it("préserve les autres filtres et ajoute companyId", () => {
    expect(tenantWhere("A", { status: "PUBLISHED" })).toEqual({
      status: "PUBLISHED",
      companyId: "A",
    });
  });

  it("ÉCRASE tout companyId fourni par l'appelant (invariant de sécurité)", () => {
    // Une tentative de cibler un autre tenant est neutralisée.
    const where = tenantWhere("A", { companyId: "B", status: "DRAFT" });
    expect(where.companyId).toBe("A");
    expect(where.status).toBe("DRAFT");
  });
});
