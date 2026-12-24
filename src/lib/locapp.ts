export type VendorRow = {
  id: string;
  owner_id: string | null;
  business_name: string;
  business_type: string | null;
  category: string;
  description: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  municipality: string | null;
  province: string;
  country_name?: string | null;
  country_code?: string | null;
  currency_code?: string | null;
  business_presence?: "physical" | "virtual";
  website_url?: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  tiktok_url?: string | null;
  youtube_url?: string | null;
  linkedin_url?: string | null;
  owner_email_verified?: boolean;
  timezone?: string | null;
  latitude: number | null;
  longitude: number | null;
  open_24h: boolean;
  atm_cash_status: "has_money" | "no_money" | null;
  atm_cash_checked_at: string | null;
  image_url: string | null;
  gallery_urls?: string[];
  verification_status: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  vendor_id: string;
  owner_id: string | null;
  name: string;
  brand: string | null;
  category: string | null;
  detail: string | null;
  description: string | null;
  price: number | null;
  currency: string;
  stock_quantity: number | null;
  available: boolean;
  image_urls: string[];
  is_demo: boolean;
  status: string;
  created_at: string;
  updated_at: string;
};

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
  | "country_name"
  | "country_code"
  | "currency_code"
  | "business_presence"
  | "website_url"
  | "facebook_url"
  | "instagram_url"
  | "tiktok_url"
  | "youtube_url"
  | "linkedin_url"
  | "owner_email_verified"
  | "timezone"
  | "latitude"
  | "longitude"
  | "open_24h"
  | "atm_cash_status"
  | "atm_cash_checked_at"
  | "image_url"
  | "verification_status"
  | "is_demo"
  | "updated_at"
  | "created_at"
> & { product_count?: number; gallery_urls?: string[] };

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
> & { vendor: Pick<PublicVendor, "id" | "business_name" | "municipality" | "address" | "country_name" | "latitude" | "longitude" | "is_demo"> | null };

export const DEFAULT_MAP_CENTER: [number, number] = [20, 0];

export type CategoryKey =
  | "farmacia"
  | "restaurante"
  | "supermercado"
  | "loja"
  | "hotel"
  | "hospital"
  | "reboque"
  | "atm"
  | "outros";

const CATEGORY_ALIASES: Record<string, CategoryKey> = {
  farmacia: "farmacia",
  farmacias: "farmacia",
  restaurante: "restaurante",
  restaurantes: "restaurante",
  supermercado: "supermercado",
  supermercados: "supermercado",
  loja: "loja",
  lojas: "loja",
  "lojas e comercio": "loja",
  "comercio geral": "loja",
  hotel: "hotel",
  hoteis: "hotel",
  hospital: "hospital",
  hospitais: "hospital",
  clinica: "hospital",
  clinicas: "hospital",
  "hospital clinica": "hospital",
  "hospital e clinica": "hospital",
  "hospitais e clinicas": "hospital",
  "hospitais clinicas": "hospital",
  reboque: "reboque",
  reboques: "reboque",
  atm: "atm",
  multicaixa: "atm",
  "caixa automatico": "atm",
  "caixa automatica": "atm",
  outros: "outros",
  "outros servicos": "outros",
};

/** Maps normalized category keys and existing Portuguese labels to Locapp categories. */
export function normalizeCategoryKey(category: string | null | undefined): CategoryKey {
  const normalized = (category ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return CATEGORY_ALIASES[normalized] ?? "outros";
}

export type CategoryInfo = { key: CategoryKey; label: string; singular: string; hint: string };

/** All establishment areas Locapp lists. Whether one shows as "Disponível" depends on registered establishments. */
export const CATEGORIES: CategoryInfo[] = [
  { key: "farmacia", label: "Farmácias", singular: "Farmácia", hint: "Medicamentos e saúde" },
  { key: "restaurante", label: "Restaurantes", singular: "Restaurante", hint: "Refeições e pratos" },
  { key: "supermercado", label: "Supermercados", singular: "Supermercado", hint: "Mercearia e casa" },
  { key: "loja", label: "Lojas e comércio", singular: "Loja", hint: "Eletrónica, moda e mais" },
  { key: "hotel", label: "Hotéis", singular: "Hotel", hint: "Alojamento" },
  { key: "hospital", label: "Hospitais e clínicas", singular: "Hospital / clínica", hint: "Consultas e urgências" },
  { key: "reboque", label: "Reboques", singular: "Reboque", hint: "Assistência rodoviária" },
  { key: "atm", label: "ATM", singular: "ATM", hint: "Localização e estado dos caixas automáticos" },
  { key: "outros", label: "Outros serviços", singular: "Outro negócio", hint: "Serviços diversos" },
];

export function categoryInfo(key: string | null | undefined): CategoryInfo {
  const normalizedKey = normalizeCategoryKey(key);
  return CATEGORIES.find((c) => c.key === normalizedKey) ?? CATEGORIES[CATEGORIES.length - 1]!;
}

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

/** Administrative areas are entered as free text because names and levels vary by country. */

export function formatPrice(value: number | null | undefined, currency = "") {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "Preço sob consulta";
  if (currency === "Kz") currency = "AOA";
  const amount = Number(value);
  if (!currency) return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount);
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(amount)} ${currency}`;
  }
}

export function formatDate(value: string | null | undefined) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(d);
}

export function formatDateTime(value: string | null | undefined, timeZone?: string) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).format(d);
}

export function atmCashStatusLabel(status: VendorRow["atm_cash_status"]) {
  if (status === "has_money") return "Tem dinheiro";
  if (status === "no_money") return "Sem dinheiro";
  return "Sem confirmação";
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

export function whatsappUrl(phone: string, message?: string) {
  const digits = phone.replace(/[^\d]/g, "");
  const full = digits;
  return `https://wa.me/${full}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

/** Resolves Appwrite file IDs and legacy absolute media URLs for public pages. */
export function mediaUrl(u: string | null | undefined) {
  if (!u) return null;
  if (/^[pe][a-f0-9]{32}$/i.test(u)) {
    const endpoint = (import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined)?.replace(/\/+$/, "") || "https://fra.cloud.appwrite.io/v1";
    const project = (import.meta.env.VITE_APPWRITE_PROJECT_ID as string | undefined) || "6ab3b4f60024bedabd55";
    const url = new URL(`${endpoint}/storage/buckets/6af0b2160005f9e0a921/files/${encodeURIComponent(u)}/view`);
    url.searchParams.set("project", project);
    return url.toString();
  }
  return u;
}

export type AiSource = {
  id: string;
  kind: "produto" | "serviço" | "empresa" | "conteúdo" | "evento";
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

const BUSINESS_TYPE_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.filter((c) => c.key !== "outros").map((c) => [c.key, c.singular]),
);

/** Human label for a vendor's business type (older records stored the raw category key). */
export function businessTypeLabel(value: string | null | undefined) {
  if (!value) return null;
  return BUSINESS_TYPE_LABELS[value.trim().toLowerCase()] ?? value;
}
