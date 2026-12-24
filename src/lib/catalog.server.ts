import type { PublicProduct, PublicVendor } from "./locapp";

type AppwriteRow = { $id: string; $createdAt?: string; $updatedAt?: string; data?: Record<string, unknown>; [key: string]: unknown };
const endpoint = () => (process.env.APPWRITE_ENDPOINT ?? "").replace(/\/+$/, "");
const projectId = () => process.env.APPWRITE_PROJECT_ID ?? "";
const databaseId = () => process.env.APPWRITE_DATABASE_ID ?? "";
const apiKey = () => process.env.APPWRITE_API_KEY ?? "";

function config() {
  if (!endpoint() || !projectId() || !databaseId() || !apiKey()) {
    throw new Error("Configuração Appwrite incompleta no servidor.");
  }
}

export function appwriteId(row: AppwriteRow): string {
  return String(row.$id ?? row.id ?? "");
}

export function rowData(row: AppwriteRow): Record<string, unknown> {
  return (row.data && typeof row.data === "object" ? row.data : row) as Record<string, unknown>;
}

const TABLE_IDS = {
  vendors: "vendors",
  products: "products",
  contents: "6ae0baa4001090ac39cb",
  status: "status_idx",
  listings: "listings",
  services: "services",
  events: "events",
  vendor_ratings: "vendor_ratings",
} as const;

const PUBLIC_ROWS_CACHE_TTL = 15_000;
const publicRowsCache = new Map<keyof typeof TABLE_IDS, { expiresAt: number; rows: AppwriteRow[] }>();
const publicRowsPending = new Map<keyof typeof TABLE_IDS, Promise<AppwriteRow[]>>();

export function invalidatePublicRowsCache(tableName?: keyof typeof TABLE_IDS) {
  if (tableName) publicRowsCache.delete(tableName);
  else publicRowsCache.clear();
}

export async function listRows(tableName: keyof typeof TABLE_IDS): Promise<AppwriteRow[]> {
  config();
  const cached = publicRowsCache.get(tableName);
  if (cached && cached.expiresAt > Date.now()) return cached.rows;

  const pending = publicRowsPending.get(tableName);
  if (pending) return pending;

  const request = (async () => {
    // TablesDB endpoints require the table ID. These IDs were verified in the Locapp database.
    const tableId = TABLE_IDS[tableName];
    const all: AppwriteRow[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const url = new URL(`${endpoint()}/tablesdb/${databaseId()}/tables/${tableId}/rows`);
      url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [pageSize] }));
      url.searchParams.append("queries[]", JSON.stringify({ method: "offset", values: [offset] }));
      const response = await fetch(url, {
        headers: { "X-Appwrite-Project": projectId(), "X-Appwrite-Key": apiKey(), "Content-Type": "application/json" },
        cache: "no-store",
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        console.error("Appwrite TablesDB error", tableId, response.status, detail.slice(0, 500));
        throw new Error(`Appwrite não conseguiu ler a tabela ${tableId} (HTTP ${response.status}).`);
      }
      const payload = (await response.json()) as { rows?: AppwriteRow[] };
      const rows = Array.isArray(payload.rows) ? payload.rows : [];
      all.push(...rows);
      if (rows.length < pageSize) break;
    }
    publicRowsCache.set(tableName, { rows: all, expiresAt: Date.now() + PUBLIC_ROWS_CACHE_TTL });
    return all;
  })();

  publicRowsPending.set(tableName, request);
  try {
    return await request;
  } finally {
    publicRowsPending.delete(tableName);
  }
}

export function isApprovedVendor(row: AppwriteRow): boolean {
  const status = String(rowData(row).verification_status ?? "").toLowerCase();
  return status === "approved" || status === "verified";
}

export function isPublishedProduct(row: AppwriteRow): boolean {
  return String(rowData(row).status ?? "").toLowerCase() === "published";
}

const text = (v: unknown, fallback = "") => typeof v === "string" ? v : fallback;
const nullableText = (v: unknown) => typeof v === "string" && v.trim() ? v : null;
const numberOrNull = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null;
const imageList = (v: unknown): string[] => Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const socialLinks = (v: unknown): Record<string, string> => {
  try {
    const parsed = typeof v === "string" ? JSON.parse(v) : v;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key, url]) =>
      ["facebook", "instagram", "tiktok", "youtube", "linkedin"].includes(key)
      && typeof url === "string" && (url.startsWith("https://") || url.startsWith("http://")),
    ));
  } catch {
    return {};
  }
};

export function mapVendor(row: AppwriteRow, productCount = 0): PublicVendor {
  const d = rowData(row);
  const businessType = text(d.business_type, "outros");
  return {
    id: appwriteId(row),
    business_name: text(d.business_name),
    category: text(d.category) || businessType,
    business_type: businessType,
    description: text(d.description),
    phone: text(d.phone),
    whatsapp: nullableText(d.whatsapp),
    address: text(d.address),
    municipality: text(d.municipality),
    province: text(d.province),
    country_name: nullableText(d.country_name),
    country_code: nullableText(d.country_code)?.toUpperCase() ?? null,
    currency_code: nullableText(d.currency_code)?.toUpperCase() ?? null,
    business_presence: d.business_presence === "virtual" ? "virtual" : "physical",
    website_url: nullableText(d.website_url),
    social_links: socialLinks(d.social_links),
    owner_email_verified: d.owner_email_verified === true,
    timezone: nullableText(d.timezone),
    latitude: d.business_presence === "virtual" ? null : numberOrNull(d.latitude),
    longitude: d.business_presence === "virtual" ? null : numberOrNull(d.longitude),
    open_24h: typeof d.open_24h === "boolean" ? d.open_24h : false,
    atm_cash_status: d.atm_cash_status === "has_money" || d.atm_cash_status === "no_money" ? d.atm_cash_status : null,
    atm_cash_checked_at: nullableText(d.atm_cash_checked_at),
    image_url: nullableText(d.image_url),
    gallery_urls: imageList(d.gallery_urls).slice(0, 5),
    verification_status: text(d.verification_status),
    is_demo: false,
    updated_at: nullableText(d.updated_at) ?? nullableText(row.$updatedAt) ?? nullableText(d.created_at),
    created_at: text(d.created_at, text(row.$createdAt)),
    product_count: productCount,
  } as PublicVendor;
}

export function mapProduct(row: AppwriteRow, vendorRow?: AppwriteRow): PublicProduct {
  const d = rowData(row);
  const v = vendorRow ? mapVendor(vendorRow) : null;
  return {
    id: appwriteId(row),
    vendor_id: text(d.vendor_id),
    name: text(d.name),
    brand: nullableText(d.brand),
    category: text(d.category),
    detail: nullableText(d.model),
    description: text(d.description),
    price: numberOrNull(d.price),
    currency: text(d.currency, text(rowData(vendorRow ?? ({ data: {} } as AppwriteRow)).currency_code)),
    stock_quantity: typeof d.stock_quantity === "number" ? d.stock_quantity : null,
    available: typeof d.stock_quantity === "number" ? d.stock_quantity > 0 : true,
    image_urls: imageList(d.image_urls),
    is_demo: false,
    updated_at: nullableText(d.updated_at) ?? nullableText(row.$updatedAt) ?? nullableText(d.created_at),
    vendor: v ? {
      id: v.id, business_name: v.business_name, municipality: v.municipality, address: v.address, country_name: v.country_name,
      latitude: v.latitude, longitude: v.longitude, is_demo: false,
    } : null,
  } as PublicProduct;
}
