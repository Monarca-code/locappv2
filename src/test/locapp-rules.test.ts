import { describe, expect, it } from "vitest";
import { atmCashStatusLabel, distanceKm, formatDateTime, formatPrice, whatsappUrl } from "@/lib/locapp";

describe("Locapp rules", () => {
  it("shows 'Preço sob consulta' when a product has no price (never invents one)", () => {
    expect(formatPrice(null)).toBe("Preço sob consulta");
    expect(formatPrice(undefined)).toBe("Preço sob consulta");
  });

  it("formats prices using the supplied ISO currency", () => {
    expect(formatPrice(1250, "AOA")).toContain("AOA");
    expect(formatPrice(1250, "EUR")).toContain("€");
  });

  it("measures distance between two geographic coordinates", () => {
    // Aviação to Talatona is roughly 9 km
    const d = distanceKm([-8.8383, 13.2344], [-8.9147, 13.183]);
    expect(d).toBeGreaterThan(8);
    expect(d).toBeLessThan(11);
  });

  it("uses the international phone number supplied without assuming a country", () => {
    expect(whatsappUrl("+351 912 345 678")).toBe("https://wa.me/351912345678");
    expect(whatsappUrl("912 345 678")).toBe("https://wa.me/912345678");
  });
});

describe("business type labels", () => {
  it("turns imported raw keys into readable labels and keeps free text", async () => {
    const { businessTypeLabel } = await import("@/lib/locapp");
    expect(businessTypeLabel("restaurante")).toBe("Restaurante");
    expect(businessTypeLabel("farmacia")).toBe("Farmácia");
    expect(businessTypeLabel("Comércio Geral")).toBe("Comércio Geral");
  });
});

describe("Multicaixa cash status", () => {
  it("labels confirmed and unknown cash availability clearly", () => {
    expect(atmCashStatusLabel("has_money")).toBe("Tem dinheiro");
    expect(atmCashStatusLabel("no_money")).toBe("Sem dinheiro");
    expect(atmCashStatusLabel(null)).toBe("Sem confirmação");
  });

  it("formats confirmation timestamps in the establishment timezone when supplied", () => {
    expect(formatDateTime("2026-12-06T12:00:00.000Z", "Africa/Luanda")).toContain("13:00");
  });
});

describe("WhatsApp messages", () => {
  it("pre-fills an encoded message when contacting about a product", async () => {
    const { whatsappUrl } = await import("@/lib/locapp");
    expect(whatsappUrl("+351912345678", 'Olá! Vi "Paracetamol" na Locapp.')).toBe(
      "https://wa.me/351912345678?text=Ol%C3%A1!%20Vi%20%22Paracetamol%22%20na%20Locapp.",
    );
  });
});
