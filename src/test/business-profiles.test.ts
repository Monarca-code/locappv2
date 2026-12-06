import { describe, expect, it } from "vitest";
import { businessProfile } from "@/lib/business-profiles";
import { categoryInfo } from "@/lib/locapp";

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

  it("hospitals and Multicaixa cannot publish items, while tow services can", () => {
    expect(businessProfile("hospital").canPublishItems).toBe(false);
    expect(businessProfile("atm").canPublishItems).toBe(false);
    expect(businessProfile("reboque").canPublishItems).toBe(true);

    for (const key of ["hospital", "reboque", "atm"]) {
      const p = businessProfile(key);
      expect(p.stockLabel).toBeNull();
      expect(p.priceRequired).toBe(false);
    }
  });

  it("normalizes established category labels before applying publication rules", () => {
    expect(businessProfile("Hospitais e clínicas").key).toBe("hospital");
    expect(businessProfile("Hospitais e clínicas").canPublishItems).toBe(false);
    expect(businessProfile("Multicaixa").key).toBe("atm");
    expect(businessProfile("Multicaixa").canPublishItems).toBe(false);
    expect(categoryInfo("Caixa automático").key).toBe("atm");
  });

  it("hotels price per night", () => {
    expect(businessProfile("hotel").priceLabel).toBe("Preço por noite (Kz)");
  });

  it("unknown types fall back to the generic profile", () => {
    expect(businessProfile("qualquer").key).toBe("outros");
    expect(businessProfile(null).key).toBe("outros");
  });
});
