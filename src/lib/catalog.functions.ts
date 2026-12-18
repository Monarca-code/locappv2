import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PublicProduct, PublicVendor } from "./locapp";
import { businessProfile } from "./business-profiles";
import { appwriteId, isApprovedVendor, isPublishedProduct, listRows, mapProduct, mapVendor, rowData } from "./catalog.server";

const sanitize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const matches = (value: unknown, term: string) => sanitize(String(value ?? "")).includes(term);
async function catalog() {
  const [vendorRows, productRows] = await Promise.all([listRows("vendors"), listRows("products")]);
  const approved = vendorRows.filter(isApprovedVendor);
  const vendorMap = new Map(approved.map((r) => [appwriteId(r), r]));
  const products = productRows.filter(isPublishedProduct).filter((r) => {
    const vendor = vendorMap.get(String(rowData(r).vendor_id));
    if (!vendor) return false;
    const data = rowData(vendor);
    return businessProfile(String(data.category ?? data.business_type ?? "outros")).canPublishItems;
  });
  return { vendorRows: approved, vendorMap, productRows: products };
}
function countProducts(rows: Awaited<ReturnType<typeof catalog>>["productRows"]) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const id = String(rowData(row).vendor_id ?? "");
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}
const productOrder = (a: PublicProduct, b: PublicProduct, sort: string) => {
  if (sort === "price_asc") return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
  if (sort === "price_desc") return (b.price ?? -1) - (a.price ?? -1);
  if (sort === "name") return a.name.localeCompare(b.name);
  return (b.updated_at ?? "").localeCompare(a.updated_at ?? "");
};

export const listVendors = createServerFn({ method: "GET" })
  .validator((input: unknown) => z.object({
    category: z.string().max(60).optional(), limit: z.number().int().min(1).max(200).optional(),
    q: z.string().max(120).optional(), open24: z.boolean().optional(),
  }).parse(input ?? {}))
  .handler(async ({ data }) => {
    const { vendorRows, productRows } = await catalog();
    const counts = countProducts(productRows);
    let rows = vendorRows.map((r) => mapVendor(r, counts.get(appwriteId(r)) ?? 0));
    if (data.category) rows = rows.filter((v) => sanitize(v.category) === sanitize(data.category!));
    if (data.open24) rows = rows.filter((v) => v.open_24h);
    if (data.q) rows = rows.filter((v) => [v.business_name, v.business_type, v.address, v.municipality, v.province, v.country_name, v.country_code].some((x) => matches(x, sanitize(data.q!))));
    return rows.slice(0, data.limit ?? 200);
  });

export const listProducts = createServerFn({ method: "GET" })
  .validator((input: unknown) => z.object({
    q: z.string().max(120).optional(), category: z.string().max(60).optional(),
    vendorId: z.string().optional(), sort: z.enum(["recent", "price_asc", "price_desc", "name"]).optional(),
    limit: z.number().int().min(1).max(200).optional(),
  }).parse(input ?? {}))
  .handler(async ({ data }) => {
    const { vendorMap, productRows } = await catalog();
    let rows = productRows.map((r) => mapProduct(r, vendorMap.get(String(rowData(r).vendor_id))));
    if (data.vendorId) rows = rows.filter((p) => p.vendor_id === data.vendorId);
    if (data.category) rows = rows.filter((p) => sanitize(p.category ?? "") === sanitize(data.category!));
    if (data.q) rows = rows.filter((p) => [p.name, p.brand, p.category, p.description].some((x) => matches(x, sanitize(data.q!))));
    rows.sort((a, b) => productOrder(a, b, data.sort ?? "recent"));
    return rows.slice(0, data.limit ?? 60);
  });

export const listProductCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { productRows } = await catalog();
  const counts = new Map<string, number>();
  for (const row of productRows) {
    const category = String(rowData(row).category ?? "");
    if (category) counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
});

export const getVendor = createServerFn({ method: "GET" })
  .validator((input: unknown) => z.object({ id: z.string().min(1).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { vendorRows, vendorMap, productRows } = await catalog();
    const row = vendorRows.find((r) => appwriteId(r) === data.id);
    if (!row) return null;
    const counts = countProducts(productRows);
    const products = productRows.filter((r) => String(rowData(r).vendor_id) === data.id)
      .map((r) => mapProduct(r, vendorMap.get(data.id)));
    return { vendor: mapVendor(row, counts.get(data.id) ?? 0), products };
  });

export const getStats = createServerFn({ method: "GET" }).handler(async () => {
  const { vendorRows, productRows } = await catalog();
  const categories: Record<string, number> = {};
  for (const row of vendorRows) {
    const category = String(rowData(row).category || rowData(row).business_type || "outros");
    categories[category] = (categories[category] ?? 0) + 1;
  }
  return { vendors: vendorRows.length, products: productRows.length, categories };
});

export const getProduct = createServerFn({ method: "GET" })
  .validator((input: unknown) => z.object({ id: z.string().min(1).max(128) }).parse(input))
  .handler(async ({ data }) => {
    const { vendorMap, productRows } = await catalog();
    const row = productRows.find((r) => appwriteId(r) === data.id);
    if (!row) return null;
    const product = mapProduct(row, vendorMap.get(String(rowData(row).vendor_id)));
    const vendorId = product.vendor_id;
    const similar = productRows.filter((r) => appwriteId(r) !== data.id && String(rowData(r).vendor_id) !== vendorId && sanitize(String(rowData(r).name ?? "")) === sanitize(product.name))
      .slice(0, 12).map((r) => mapProduct(r, vendorMap.get(String(rowData(r).vendor_id))));
    const moreFromVendor = productRows.filter((r) => appwriteId(r) !== data.id && String(rowData(r).vendor_id) === vendorId)
      .slice(0, 8).map((r) => mapProduct(r, vendorMap.get(vendorId)));
    return { product, vendor: vendorMap.has(vendorId) ? mapVendor(vendorMap.get(vendorId)!) : null, similar, moreFromVendor };
  });
