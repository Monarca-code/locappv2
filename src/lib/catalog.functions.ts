import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { PublicProduct, PublicVendor } from "./locapp";
import { createPublicClient, signMediaPaths } from "./catalog.server";

const VENDOR_COLS =
  "id,business_name,category,business_type,description,phone,whatsapp,address,municipality,province,latitude,longitude,open_24h,image_url,verification_status,is_demo,updated_at,created_at";
const PRODUCT_COLS =
  "id,vendor_id,name,brand,category,detail,description,price,currency,stock_quantity,available,image_urls,is_demo,updated_at,vendor:vendors(id,business_name,municipality,address,latitude,longitude,is_demo)";

function sanitizeTerm(q: string) {
  return q.replace(/[%,()*\\]/g, " ").trim().slice(0, 80);
}

async function withSignedProducts(client: ReturnType<typeof createPublicClient>, rows: PublicProduct[]) {
  const paths = rows.flatMap((r) => r.image_urls ?? []);
  const signed = await signMediaPaths(client, paths);
  return rows.map((r) => ({ ...r, image_urls: (r.image_urls ?? []).map((p) => signed.get(p) ?? p) }));
}

async function withSignedVendors(client: ReturnType<typeof createPublicClient>, rows: PublicVendor[]) {
  const signed = await signMediaPaths(
    client,
    rows.map((r) => r.image_url ?? "").filter(Boolean),
  );
  return rows.map((r) => ({ ...r, image_url: r.image_url ? (signed.get(r.image_url) ?? r.image_url) : null }));
}

export const listVendors = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z
      .object({
        category: z.string().max(20).optional(),
        limit: z.number().int().min(1).max(200).optional(),
        q: z.string().max(120).optional(),
        open24: z.boolean().optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const client = createPublicClient();
    let query = client.from("vendors").select(VENDOR_COLS).order("created_at", { ascending: false }).limit(data.limit ?? 200);
    if (data.category) query = query.eq("category", data.category);
    if (data.open24) query = query.eq("open_24h", true);
    if (data.q) {
      const t = sanitizeTerm(data.q);
      if (t) query = query.or(`business_name.ilike.%${t}%,municipality.ilike.%${t}%,address.ilike.%${t}%,business_type.ilike.%${t}%`);
    }
    const { data: vendors, error } = await query;
    if (error) throw new Error("Não foi possível carregar os estabelecimentos.");
    const ids = (vendors ?? []).map((v) => v.id);
    const counts = new Map<string, number>();
    if (ids.length) {
      const { data: prods } = await client.from("products").select("vendor_id").in("vendor_id", ids).limit(5000);
      for (const p of prods ?? []) counts.set(p.vendor_id, (counts.get(p.vendor_id) ?? 0) + 1);
    }
    const rows: PublicVendor[] = (vendors ?? []).map((v) => ({ ...v, product_count: counts.get(v.id) ?? 0 }));
    return withSignedVendors(client, rows);
  });

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z
      .object({
        q: z.string().max(120).optional(),
        category: z.string().max(60).optional(),
        vendorId: z.string().uuid().optional(),
        sort: z.enum(["recent", "price_asc", "price_desc", "name"]).optional(),
        limit: z.number().int().min(1).max(200).optional(),
      })
      .parse(input ?? {}),
  )
  .handler(async ({ data }) => {
    const client = createPublicClient();
    let query = client.from("products").select(PRODUCT_COLS).limit(data.limit ?? 60);
    if (data.vendorId) query = query.eq("vendor_id", data.vendorId);
    if (data.category) query = query.eq("category", data.category);
    if (data.q) {
      const t = sanitizeTerm(data.q);
      if (t) query = query.or(`name.ilike.%${t}%,brand.ilike.%${t}%,category.ilike.%${t}%,description.ilike.%${t}%`);
    }
    switch (data.sort) {
      case "price_asc":
        query = query.order("price", { ascending: true, nullsFirst: false });
        break;
      case "price_desc":
        query = query.order("price", { ascending: false, nullsFirst: false });
        break;
      case "name":
        query = query.order("name", { ascending: true });
        break;
      default:
        query = query.order("updated_at", { ascending: false });
    }
    const { data: rows, error } = await query;
    if (error) throw new Error("Não foi possível carregar os produtos.");
    return withSignedProducts(client, (rows ?? []) as unknown as PublicProduct[]);
  });

export const listProductCategories = createServerFn({ method: "GET" }).handler(async () => {
  const client = createPublicClient();
  const { data } = await client.from("products").select("category").limit(5000);
  const counts = new Map<string, number>();
  for (const r of data ?? []) if (r.category) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count }));
});

export const getVendor = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const client = createPublicClient();
    const { data: vendor } = await client.from("vendors").select(VENDOR_COLS).eq("id", data.id).maybeSingle();
    if (!vendor) return null;
    const { data: products } = await client
      .from("products")
      .select(PRODUCT_COLS)
      .eq("vendor_id", data.id)
      .order("updated_at", { ascending: false })
      .limit(200);
    const v = (await withSignedVendors(client, [{ ...vendor, product_count: products?.length ?? 0 }]))[0]!;
    return { vendor: v, products: await withSignedProducts(client, (products ?? []) as unknown as PublicProduct[]) };
  });

export const getStats = createServerFn({ method: "GET" }).handler(async () => {
  const client = createPublicClient();
  const [v, p] = await Promise.all([
    client.from("vendors").select("category").limit(5000),
    client.from("products").select("id", { count: "exact", head: true }),
  ]);
  const categories: Record<string, number> = {};
  for (const row of v.data ?? []) categories[row.category] = (categories[row.category] ?? 0) + 1;
  return { vendors: v.data?.length ?? 0, products: p.count ?? 0, categories };
});

export const getProduct = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const client = createPublicClient();
    const { data: row } = await client.from("products").select(PRODUCT_COLS).eq("id", data.id).maybeSingle();
    if (!row) return null;
    const product = (await withSignedProducts(client, [row as unknown as PublicProduct]))[0]!;
    const { data: vendorRow } = await client.from("vendors").select(VENDOR_COLS).eq("id", product.vendor_id).maybeSingle();
    const vendor = vendorRow ? (await withSignedVendors(client, [vendorRow as PublicVendor]))[0]! : null;

    // Same product at other establishments, for price comparison (matched by name).
    const term = sanitizeTerm(product.name);
    const [{ data: similar }, { data: sameVendor }] = await Promise.all([
      term
        ? client.from("products").select(PRODUCT_COLS).ilike("name", term).neq("id", product.id).neq("vendor_id", product.vendor_id).limit(12)
        : Promise.resolve({ data: [] as unknown[] }),
      client
        .from("products")
        .select(PRODUCT_COLS)
        .eq("vendor_id", product.vendor_id)
        .neq("id", product.id)
        .order("updated_at", { ascending: false })
        .limit(8),
    ]);
    return {
      product,
      vendor,
      similar: await withSignedProducts(client, (similar ?? []) as unknown as PublicProduct[]),
      moreFromVendor: await withSignedProducts(client, (sameVendor ?? []) as unknown as PublicProduct[]),
    };
  });
