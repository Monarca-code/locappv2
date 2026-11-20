import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PublicProduct, PublicVendor } from "./locapp";
import { appwriteId, isApprovedVendor, isPublishedProduct, listRows, mapProduct, mapVendor, rowData } from "./catalog.server";

const vendorInput = z.object({
  category: z.string().max(40).optional(),
  limit: z.number().int().min(1).max(200).optional(),
  q: z.string().max(120).optional(),
  open24: z.boolean().optional(),
});
const productInput = z.object({
  q: z.string().max(120).optional(),
  category: z.string().max(60).optional(),
  vendorId: z.string().max(64).optional(),
  sort: z.enum(["recent", "price_asc", "price_desc", "name"]).optional(),
  limit: z.number().int().min(1).max(200).optional(),
});
const normalize = (value: string) => value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().trim();
const matches = (value: unknown, term: string) => normalize(String(value ?? "")).includes(normalize(term));

async function catalog() {
  const [vendorRows, productRows] = await Promise.all([listRows("vendors"), listRows("products")]);
  const vendors = vendorRows.filter(isApprovedVendor).map(mapVendor);
  const vendorById = new Map(vendors.map((v) => [v.id, v]));
  const products = productRows
    .filter(isPublishedProduct)
    .map((row) => {
      const vendor = vendorById.get(String(rowData(row).vendor_id ?? ""));
      return vendor ? mapProduct(row, vendor) : null;
    })
    .filter((p): p is PublicProduct => p !== null);
  const counts = new Map<string, number>();
  for (const product of products) counts.set(product.vendor_id, (counts.get(product.vendor_id) ?? 0) + 1);
  return { vendors: vendors.map((v) => ({ ...v, product_count: counts.get(v.id) ?? 0 })), products };
}

export const listVendors = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => vendorInput.parse(input ?? {}))
  .handler(async ({ data }) => {
    const { vendors } = await catalog();
    let rows = vendors as PublicVendor[];
    if (data.category) rows = rows.filter((v) => v.category === data.category);
    if (data.open24) rows = rows.filter((v) => v.open_24h);
    if (data.q) rows = rows.filter((v) => [v.business_name, v.municipality, v.address, v.business_type].some((v) => matches(v, data.q!)));
    return rows.slice(0, data.limit ?? 200);
  });

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => productInput.parse(input ?? {}))
  .handler(async ({ data }) => {
    let rows = (await catalog()).products;
    if (data.vendorId) rows = rows.filter((p) => p.vendor_id === data.vendorId);
    if (data.category) rows = rows.filter((p) => p.category === data.category);
    if (data.q) rows = rows.filter((p) => [p.name, p.brand, p.category, p.description].some((v) => matches(v, data.q!)));
    switch (data.sort) {
      case "price_asc": rows.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity)); break;
      case "price_desc": rows.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity)); break;
      case "name": rows.sort((a, b) => a.name.localeCompare(b.name, "pt")); break;
      default: rows.sort((a, b) => (Date.parse(b.updated_at ?? "") || 0) - (Date.parse(a.updated_at ?? "") || 0));
    }
    return rows.slice(0, data.limit ?? 60);
  });

export const listProductCategories = createServerFn({ method: "GET" }).handler(async () => {
  const counts = new Map<string, number>();
  for (const product of (await catalog()).products) {
    if (product.category) counts.set(product.category, (counts.get(product.category) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
});

export const getVendor = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ id: z.string().min(1).max(64) }).parse(input))
  .handler(async ({ data }) => {
    const { vendors, products } = await catalog();
    const vendor = vendors.find((v) => v.id === data.id);
    if (!vendor) return null;
    const ownProducts = products.filter((p) => p.vendor_id === data.id);
    return { vendor: { ...vendor, product_count: ownProducts.length }, products: ownProducts.slice(0, 200) };
  });

export const getStats = createServerFn({ method: "GET" }).handler(async () => {
  const { vendors, products } = await catalog();
  const categories: Record<string, number> = {};
  for (const vendor of vendors) categories[vendor.category] = (categories[vendor.category] ?? 0) + 1;
  return { vendors: vendors.length, products: products.length, categories };
});

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ id: z.string().min(1).max(64) }).parse(input))
  .handler(async ({ data }) => {
    const { vendors, products } = await catalog();
    const product = products.find((p) => p.id === data.id);
    if (!product) return null;
    const vendor = vendors.find((v) => v.id === product.vendor_id) ?? null;
    const term = normalize(product.name);
    const similar = products.filter((p) => p.id !== product.id && p.vendor_id !== product.vendor_id && normalize(p.name) === term).slice(0, 12);
    const moreFromVendor = products.filter((p) => p.vendor_id === product.vendor_id && p.id !== product.id).slice(0, 8);
    return { product, vendor, similar, moreFromVendor };
  });
