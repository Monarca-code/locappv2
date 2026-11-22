import { describe, expect, it } from "vitest";
import { businessProfile } from "@/lib/business-profiles";

describe("Business dashboard per establishment type", () => {
  it("pharmacies publish medicines with required price, stock and dosage", () => {
    const p = businessProfile("farmacia");
    expect(p.priceRequired).toBe(true);
    expect(p.stockLabel).toBe("Quantidade em stock");
    expect(p.detailLabel).toBe("Dosagem / apresentação");
  });

  it("restaurants publish dishes with preparation time", () => {
    const p = businessProfile("restaurante");
    expect(p.item).toBe("prato");
    expect(p.detailLabel).toBe("Tempo de preparação");
  });

  it("hospitals, tow services and Multicaixa publish services without stock and with optional price", () => {
    for (const key of ["hospital", "reboque", "atm"]) {
      const p = businessProfile(key);
      expect(p.stockLabel).toBeNull();
      expect(p.priceRequired).toBe(false);
    }
  });

  it("hotels price per night", () => {
    expect(businessProfile("hotel").priceLabel).toBe("Preço por noite (Kz)");
  });

  it("unknown types fall back to the generic profile", () => {
    expect(businessProfile("qualquer").key).toBe("outros");
    expect(businessProfile(null).key).toBe("outros");
  });
});
