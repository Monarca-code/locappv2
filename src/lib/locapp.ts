import type { Database } from "@/integrations/supabase/types";

export type VendorRow = Database["public"]["Tables"]["vendors"]["Row"];
export type ProductRow = Database["public"]["Tables"]["products"]["Row"];

export type PublicVendor = Pick<
  VendorRow,
  | "id"
  | "business_name"
  | "category"
  | "business_type"
  | "description"
  | "phone"
  | "whatsapp"
  | "address"
  | "municipality"
  | "province"
  | "latitude"
  | "longitude"
  | "open_24h"
  | "image_url"
  | "verification_status"
  | "is_demo"
  | "updated_at"
  | "created_at"
> & { product_count?: number };

export type PublicProduct = Pick<
  ProductRow,
  | "id"
  | "vendor_id"
  | "name"
  | "brand"
  | "category"
  | "detail"
  | "description"
  | "price"
  | "currency"
  | "stock_quantity"
  | "available"
  | "image_urls"
  | "is_demo"
  | "updated_at"
> & { vendor: Pick<PublicVendor, "id" | "business_name" | "municipality" | "address" | "latitude" | "longitude" | "is_demo"> | null };

export const LUANDA_CENTER: [number, number] = [-8.8383, 13.2344];

export type CategoryKey = "farmacia" | "restaurante" | "reboque" | "hotel" | "hospital" | "atm" | "outros";

export const CATEGORIES: { key: CategoryKey; label: string; available: boolean; hint: string }[] = [
  { key: "farmacia", label: "Farmácias", available: true, hint: "Medicamentos e saúde" },
  { key: "restaurante", label: "Restaurantes", available: false, hint: "Refeições e preços" },
  { key: "reboque", label: "Reboques", available: false, hint: "Assistência rodoviária" },
  { key: "hotel", label: "Hotéis", available: false, hint: "Alojamento" },
  { key: "hospital", label: "Hospitais", available: false, hint: "Clínicas e urgências" },
  { key: "atm", label: "Multicaixa", available: false, hint: "Dinheiro e papel" },
  { key: "outros", label: "Outros serviços", available: false, hint: "Mais por vir" },
];

export const PRODUCT_CATEGORIES: Record<"farmacia" | "restaurante", string[]> = {
  farmacia: [
    "Medicamentos",
    "Analgésicos",
    "Antibióticos",
    "Higiene",
    "Cuidados pessoais",
    "Primeiros socorros",
    "Bebé e família",
    "Dispositivos médicos",
    "Outros",
  ],
  restaurante: ["Carne", "Peixe", "Tradicional", "Acompanhamentos", "Bebidas", "Sobremesas", "Outros"],
};

export const MUNICIPALITIES = [
  "Luanda",
  "Belas",
  "Talatona",
  "Viana",
  "Cacuaco",
  "Cazenga",
  "Kilamba Kiaxi",
  "Icolo e Bengo",
  "Quissama",
];

export function formatPrice(value: number | null | undefined, currency = "Kz") {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "Preço sob consulta";
  return `${new Intl.NumberFormat("pt-AO", { maximumFractionDigits: 0 }).format(Number(value))} ${currency}`;
}

export function formatDate(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("pt-PT", { day: "2-digit", month: "short", year: "numeric" }).format(d);
}

/** Great-circle distance in km. */
export function distanceKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a[0] * Math.PI) / 180) * Math.cos((b[0] * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function hasCoords(v: { latitude: number | null; longitude: number | null } | null | undefined): v is {
  latitude: number;
  longitude: number;
} {
  return !!v && Number.isFinite(v.latitude) && Number.isFinite(v.longitude) && v.latitude !== null && v.longitude !== null;
}

export function directionsUrl(lat: number, lng: number) {
  return `https://www.openstreetmap.org/directions?to=${lat}%2C${lng}`;
}

export function whatsappUrl(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  const full = digits.startsWith("244") ? digits : `244${digits}`;
  return `https://wa.me/${full}`;
}

/** Resolves media URLs returned by the server (relative storage paths) for the browser. */
export function mediaUrl(u: string | null | undefined) {
  if (!u) return null;
  if (u.startsWith("/storage/v1/")) {
    const base = (import.meta.env['VITE_SUPABASE_URL'] as string | undefined)?.replace(/\/+$/, "") ?? "";
    return base + u;
  }
  return u;
}

export type AiSource = {
  id: string;
  kind: "produto" | "empresa" | "conteúdo";
  title: string;
  summary: string | null;
  price: number | null;
  currency: string;
  vendorName: string | null;
  vendorId: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  updatedAt: string | null;
  isDemo: boolean;
};

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  farmacia: "Farmácia",
  restaurante: "Restaurante",
  reboque: "Reboque",
  hotel: "Hotel",
  hospital: "Hospital",
  atm: "Multicaixa",
};

/** Human label for a vendor's business type (older records stored the raw category key). */
export function businessTypeLabel(value: string | null | undefined) {
  if (!value) return null;
  return BUSINESS_TYPE_LABELS[value.trim().toLowerCase()] ?? value;
}
