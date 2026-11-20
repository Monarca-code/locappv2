import type { PublicProduct, PublicVendor } from "./locapp";

type AppwriteRow = { $id: string; data?: Record<string, unknown>; [key: string]: unknown };
type AppwriteList = { total: number; rows: AppwriteRow[] };

const ENDPOINT = () => (process.env.APPWRITE_ENDPOINT ?? "").replace(/\\/+$/, "");
const PROJECT_ID = () => process.env.APPWRITE_PROJECT_ID ?? "";
const DATABASE_ID = () => process.env.APPWRITE_DATABASE_ID ?? "";
const API_KEY = () => process.env.APPWRITE_API_KEY ?? "";

function config() {
  const endpoint = ENDPOINT();
  const project = PROJECT_ID();
  const database = DATABASE_ID();
  const key = API_KEY();
  if (!endpoint || !project || !database || !key) {
    throw new Error("Configuração do Appwrite incompleta no servidor.");
  }
  return { endpoint, project, database, key };
}

/** Appwrite TablesDB access. API key is used only in server functions. */
export async function listRows(tableId: "vendors" | "products") {
  const c = config();
  const all: AppwriteRow[] = [];
  const pageSize = 500;
  for (let offset = 0; offset < 10000; offset += pageSize) {
    const url = new URL(`${c.endpoint}/tablesdb/${c.database}/tables/${tableId}/rows`);
    url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [pageSize] }));
    url.searchParams.append("queries[]", JSON.stringify({ method: "offset", values: [offset] }));
    const response = await fetch(url, {
      headers: { "X-Appwrite-Project": c.project, "X-Appwrite-Key": c.key, "Content-Type": "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("Appwrite catalog request failed", tableId, response.status, detail.slice(0, 500));
      throw new Error("Não foi possível carregar os dados do catálogo.");
    }
    const result = (await response.json()) as AppwriteList;
    all.push(...(result.rows ?? []));
    if (!result.rows?.length || all.length >= result.total) break;
  }
  return all;
}

export function rowData(row: AppwriteRow) {
  return row.data ?? {};
}

export function appwriteId(row: AppwriteRow) {
  return row.$id;
}

export function isApprovedVendor(row: AppwriteRow) {
  const status = String(rowData(row).verification_status ?? "").trim().toLowerCase();
  return status === "approved" || status === "verified";
}

export function isPublishedProduct(row: AppwriteRow) {
  return String(rowData(row).status ?? "").trim().toLowerCase() === "published";
}

export function mapVendor(row: AppwriteRow): PublicVendor {
  const d = rowData(row);
  const businessType = String(d.business_type ?? "outros").trim().toLowerCase();
  const known = ["farmacia", "restaurante", "supermercado", "loja", "hotel", "hospital", "reboque", "atm"];
  const category = known.includes(businessType) ? businessType : "outros";
  return {
    id: appwriteId(row),
    business_name: String(d.business_name ?? ""),
    category,
    business_type: String(d.business_type ?? ""),
    description: String(d.description ?? ""),
    phone: String(d.phone ?? ""),
    whatsapp: d.whatsapp ? String(d.whatsapp) : null,
    address: String(d.address ?? ""),
    municipality: String(d.municipality ?? ""),
    province: String(d.province ?? ""),
    latitude: typeof d.latitude === "number" ? d.latitude : null,
    longitude: typeof d.longitude === "number" ? d.longitude : null,
    open_24h: false,
    image_url: d.image_url ? String(d.image_url) : null,
    verification_status: String(d.verification_status ?? ""),
    is_demo: false,
    updated_at: String(rowData(row).updated_at ?? d.created_at ?? ""),
    created_at: String(d.created_at ?? ""),
    product_count: 0,
  } as PublicVendor;
}

export function mapProduct(row: AppwriteRow, vendor: PublicVendor): PublicProduct {
  const d = rowData(row);
  const images = Array.isArray(d.image_urls) ? d.image_urls.filter((v): v is string => typeof v === "string") : [];
  const price = typeof d.price === "number" ? d.price : null;
  return {
    id: appwriteId(row),
    vendor_id: String(d.vendor_id ?? ""),
    name: String(d.name ?? ""),
    brand: d.brand ? String(d.brand) : null,
    category: d.category ? String(d.category) : null,
    detail: d.model ? String(d.model) : null,
    description: d.description ? String(d.description) : null,
    price,
    currency: "Kz",
    stock_quantity: typeof d.stock_quantity === "number" ? d.stock_quantity : null,
    available: d.stock_quantity == null || Number(d.stock_quantity) > 0,
    image_urls: images,
    is_demo: false,
    updated_at: String(d.created_at ?? ""),
    vendor: {
      id: vendor.id,
      business_name: vendor.business_name,
      municipality: vendor.municipality,
      address: vendor.address,
      latitude: vendor.latitude,
      longitude: vendor.longitude,
      is_demo: false,
    },
  } as PublicProduct;
}
