import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { businessProfile } from "./business-profiles";

type Row = { $id: string; $createdAt?: string; $updatedAt?: string; data?: Record<string, unknown>; [key: string]: unknown };
const BUCKET = "6af0b2160005f9e0a921";
const TABLE = { vendors: "vendors", products: "products" } as const;

function config() {
  const endpoint = (process.env.APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1").replace(/[/]+$/, "");
  const project = process.env.APPWRITE_PROJECT_ID || "6ab3b4f60024bedabd55";
  const database = process.env.APPWRITE_DATABASE_ID || "6ae0ba56000e5d66f280";
  const apiKey = process.env.APPWRITE_API_KEY || "";
  if (!apiKey) throw new Error("APPWRITE_API_KEY não está configurada no servidor da Locapp.");
  return { endpoint, project, database, apiKey };
}

async function accountInfo(jwt: string): Promise<{ userId: string; emailVerified: boolean }> {
  const { endpoint, project } = config();
  const response = await fetch(`${endpoint}/account`, {
    headers: { "X-Appwrite-Project": project, "X-Appwrite-JWT": jwt },
    cache: "no-store",
  });
  if (!response.ok) throw new Error("A sessão expirou. Entre novamente.");
  const user = await response.json() as { $id?: string; emailVerification?: boolean };
  if (!user.$id) throw new Error("Não foi possível validar a conta.");
  return { userId: user.$id, emailVerified: user.emailVerification === true };
}

async function authorize(jwt: string): Promise<string> {
  return (await accountInfo(jwt)).userId;
}

function dataOf(row: Row) {
  return row.data && typeof row.data === "object" ? row.data : row;
}

function parseSocialLinks(value: unknown): Record<string, string> {
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter(([key, url]) =>
      ["facebook", "instagram", "tiktok", "youtube", "linkedin"].includes(key)
      && typeof url === "string" && (url.startsWith("https://") || url.startsWith("http://")),
    ));
  } catch {
    return {};
  }
}

async function appwrite(path: string, method = "GET", body?: unknown) {
  const { endpoint, project, apiKey } = config();
  const target = path.startsWith("http") ? path : `${endpoint}${path}`;
  const response = await fetch(target, {
    method,
    headers: {
      "X-Appwrite-Project": project,
      "X-Appwrite-Key": apiKey,
      "Content-Type": "application/json",
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Locapp Appwrite operation failed", response.status, result);
    throw new Error(typeof result.message === "string" ? result.message : "Falha ao comunicar com a base de dados.");
  }
  return result as Record<string, unknown>;
}

async function getRow(table: keyof typeof TABLE, id: string): Promise<Row> {
  return await appwrite(`/tablesdb/${config().database}/tables/${TABLE[table]}/rows/${encodeURIComponent(id)}`) as Row;
}

async function listRows(table: keyof typeof TABLE, queries: string[]): Promise<Row[]> {
  const { endpoint, database } = config();
  const all: Row[] = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL(`${endpoint}/tablesdb/${database}/tables/${TABLE[table]}/rows`);
    url.searchParams.set("total", "false");
    url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [100] }));
    url.searchParams.append("queries[]", JSON.stringify({ method: "offset", values: [offset] }));
    for (const query of queries) url.searchParams.append("queries[]", query);
    const result = await appwrite(url.toString());
    const rows = Array.isArray(result.rows) ? result.rows as Row[] : [];
    all.push(...rows);
    if (rows.length < 100) break;
  }
  return all;
}

async function ownedVendor(userId: string, vendorId: string): Promise<Row> {
  const row = await getRow("vendors", vendorId);
  if (String(dataOf(row).owner_id ?? "") !== userId) throw new Error("Não tem permissão para gerir este estabelecimento.");
  return row;
}

async function ownedProduct(userId: string, productId: string): Promise<Row> {
  const row = await getRow("products", productId);
  const vendorId = String(dataOf(row).vendor_id ?? "");
  if (!vendorId) throw new Error("Produto sem estabelecimento associado.");
  await ownedVendor(userId, vendorId);
  return row;
}

const authInput = z.object({ jwt: z.string().min(10) });
const vendorPayload = z.object({
  business_name: z.string().trim().min(1).max(1000),
  category: z.string().max(1000),
  business_type: z.string().trim().min(1).max(1000),
  description: z.string().max(1000),
  phone: z.string().max(1000),
  whatsapp: z.string().max(1000).nullable(),
  address: z.string().max(1000),
  municipality: z.string().max(1000).default(""),
  province: z.string().max(1000).default(""),
  country_name: z.string().max(120).default(""),
  business_presence: z.enum(["physical", "virtual"]).default("physical"),
  website_url: z.string().url().max(1200).nullable().optional(),
  social_links: z.record(z.string(), z.string().url().max(1200)).optional(),
  currency_code: z.string().regex(/^[A-Za-z]{3}$/),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  open_24h: z.boolean().optional(),
  image_url: z.string().nullable(),
  gallery_urls: z.array(z.string().min(1)).max(5).default([]),
  atm_cash_status: z.enum(["has_money", "no_money"]).nullable().optional(),
});
const productPayload = z.object({
  name: z.string().trim().min(1).max(1000),
  category: z.string().min(1).max(1000),
  price: z.number().positive().finite(),
  currency: z.string().length(3),
  detail: z.string().nullable(),
  brand: z.string().trim().min(1).max(120),
  description: z.string().max(1000),
  stock_quantity: z.number().int().min(0).nullable(),
  available: z.boolean(),
  status: z.enum(["published", "draft"]),
  image_urls: z.array(z.string().min(1).max(1200)).max(5),
});

export const getMyVendors = createServerFn({ method: "POST", strict: false })
  .validator(authInput)
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const rows = await listRows("vendors", [JSON.stringify({ method: "equal", attribute: "owner_id", values: [userId] })]);
    return rows.map((row) => {
      const d = dataOf(row);
      return {
        id: row.$id, owner_id: d.owner_id, business_name: d.business_name,
        category: d.category || d.business_type, business_type: d.business_type,
        description: d.description ?? "", phone: d.phone ?? "", whatsapp: d.whatsapp ?? null,
        address: d.address ?? "", municipality: d.municipality ?? "", province: d.province ?? "",
        country_name: d.country_name ?? "", business_presence: d.business_presence === "virtual" ? "virtual" : "physical", website_url: d.website_url ?? "", social_links: parseSocialLinks(d.social_links), owner_email_verified: d.owner_email_verified === true, country_code: d.country_code ?? "", currency_code: d.currency_code ?? "", timezone: d.timezone ?? "",
        latitude: d.latitude, longitude: d.longitude, open_24h: d.open_24h ?? false,
        atm_cash_status: d.atm_cash_status === "has_money" || d.atm_cash_status === "no_money" ? d.atm_cash_status : null,
        atm_cash_checked_at: typeof d.atm_cash_checked_at === "string" ? d.atm_cash_checked_at : null,
        image_url: d.image_url ?? null, gallery_urls: Array.isArray(d.gallery_urls) ? d.gallery_urls.slice(0, 5) : [], verification_status: d.verification_status,
        is_demo: false, created_at: d.created_at ?? row.$createdAt,
        updated_at: row.$updatedAt ?? d.created_at,
      };
    });
  });

export const updateAtmCashStatus = createServerFn({ method: "POST" })
  .validator(z.object({
    jwt: z.string().min(10),
    vendorId: z.string().min(1),
    status: z.enum(["has_money", "no_money"]),
  }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const vendor = await ownedVendor(userId, data.vendorId);
    if (businessProfile(String(dataOf(vendor).category ?? dataOf(vendor).business_type ?? "outros")).key !== "atm") {
      throw new Error("A atualização de disponibilidade só está disponível para ATM.");
    }
    const checkedAt = new Date().toISOString();
    await appwrite(`/tablesdb/${config().database}/tables/vendors/rows/${encodeURIComponent(data.vendorId)}`, "PATCH", {
      data: { atm_cash_status: data.status, atm_cash_checked_at: checkedAt },
    });
    return { status: data.status, checkedAt };
  });

export const saveVendor = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), vendorId: z.string().nullable(), payload: vendorPayload }))
  .handler(async ({ data }) => {
    const account = await accountInfo(data.jwt);
    const userId = account.userId;
    const p = data.payload;
    const values = {
      business_name: p.business_name, category: p.category, business_type: p.business_type || p.category,
      description: p.description, phone: p.phone, whatsapp: p.whatsapp || "",
      address: p.address, municipality: p.municipality, province: p.province,
      country_name: p.country_name, currency_code: p.currency_code,
      business_presence: p.business_presence, website_url: p.website_url || "", social_links: JSON.stringify(p.social_links ?? {}), owner_email_verified: account.emailVerified,
      latitude: p.business_presence === "virtual" ? 0 : p.latitude, longitude: p.business_presence === "virtual" ? 0 : p.longitude, open_24h: p.open_24h ?? false, image_url: p.image_url || "", gallery_urls: p.gallery_urls,
    };
    if (data.vendorId) {
      await ownedVendor(userId, data.vendorId);
      await appwrite(`/tablesdb/${config().database}/tables/vendors/rows/${encodeURIComponent(data.vendorId)}`, "PATCH", { data: values });
      return data.vendorId;
    }
    const created = await appwrite(`/tablesdb/${config().database}/tables/vendors/rows`, "POST", {
      rowId: crypto.randomUUID(),
      data: { ...values, owner_id: userId, verification_status: "pending", created_at: new Date().toISOString() },
    });
    return String(created.$id ?? "");
  });

export const syncVerifiedBusinessEmail = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10) }))
  .handler(async ({ data }) => {
    const account = await accountInfo(data.jwt);
    if (!account.emailVerified) throw new Error("O e-mail desta conta ainda não foi confirmado.");
    const rows = await listRows("vendors", [JSON.stringify({ method: "equal", attribute: "owner_id", values: [account.userId] })]);
    await Promise.all(rows.filter((row) => dataOf(row).owner_email_verified !== true).map((row) => appwrite(`/tablesdb/${config().database}/tables/vendors/rows/${encodeURIComponent(row.$id)}`, "PATCH", { data: { owner_email_verified: true } })));
    return { verified: true, updated: rows.length };
  });

export const getMyProducts = createServerFn({ method: "POST", strict: false })
  .validator(z.object({ jwt: z.string().min(10), vendorId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const vendor = await ownedVendor(userId, data.vendorId);
    const rows = await listRows("products", [JSON.stringify({ method: "equal", attribute: "vendor_id", values: [data.vendorId] })]);
    return rows.map((row) => {
      const d = dataOf(row);
      const stock = typeof d.stock_quantity === "number" ? d.stock_quantity : null;
      return {
        id: row.$id, vendor_id: d.vendor_id, name: d.name, category: d.category,
        price: d.price, detail: d.model ?? null, brand: d.brand ?? null,
        description: d.description ?? "", stock_quantity: stock,
        available: stock === null ? true : stock > 0, status: d.status,
        image_urls: Array.isArray(d.image_urls) ? d.image_urls : [],
        currency: String(d.currency ?? dataOf(vendor).currency_code ?? ""), is_demo: false,
        created_at: d.created_at ?? row.$createdAt, updated_at: row.$updatedAt ?? d.created_at,
      };
    });
  });

export const saveProduct = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), vendorId: z.string().min(1), productId: z.string().nullable(), payload: productPayload }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const vendor = await ownedVendor(userId, data.vendorId);
    if (!businessProfile(String(dataOf(vendor).category ?? dataOf(vendor).business_type ?? "outros")).canPublishItems) {
      throw new Error("Este tipo de estabelecimento não publica produtos ou serviços na Locapp.");
    }
    const p = data.payload;
    const establishmentCurrency = String(dataOf(vendor).currency_code ?? "").trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(establishmentCurrency)) throw new Error("Defina primeiro a moeda no perfil do estabelecimento.");
    if (p.currency.trim().toUpperCase() !== establishmentCurrency) throw new Error("A moeda do produto deve ser a mesma definida no estabelecimento.");
    const values = {
      vendor_id: data.vendorId, name: p.name, category: p.category,
      price: p.price, currency: establishmentCurrency, model: p.detail ?? "", brand: p.brand,
      description: p.description,
      ...(p.stock_quantity === null ? {} : { stock_quantity: p.stock_quantity }),
      image_urls: p.image_urls, status: p.status, condition: "novo",
    };
    if (data.productId) {
      const existing = await ownedProduct(userId, data.productId);
      if (String(dataOf(existing).vendor_id) !== data.vendorId) throw new Error("Produto não pertence a este estabelecimento.");
      await appwrite(`/tablesdb/${config().database}/tables/products/rows/${encodeURIComponent(data.productId)}`, "PATCH", { data: values });
      return data.productId;
    }
    const created = await appwrite(`/tablesdb/${config().database}/tables/products/rows`, "POST", {
      rowId: crypto.randomUUID(), data: { ...values, created_at: new Date().toISOString() },
    });
    return String(created.$id ?? "");
  });

export const setProductStatus = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), productId: z.string().min(1), status: z.enum(["published", "draft"]) }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const product = await ownedProduct(userId, data.productId);
    const vendorId = String(dataOf(product).vendor_id ?? "");
    const vendor = await ownedVendor(userId, vendorId);
    if (data.status === "published" && !businessProfile(String(dataOf(vendor).category ?? dataOf(vendor).business_type ?? "outros")).canPublishItems) {
      throw new Error("Este tipo de estabelecimento não pode publicar produtos ou serviços.");
    }
    await appwrite(`/tablesdb/${config().database}/tables/products/rows/${encodeURIComponent(data.productId)}`, "PATCH", { data: { status: data.status } });
    return true;
  });

export const deleteProduct = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), productId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const row = await ownedProduct(userId, data.productId);
    const d = dataOf(row);
    await appwrite(`/tablesdb/${config().database}/tables/products/rows/${encodeURIComponent(data.productId)}`, "DELETE");
    const images = Array.isArray(d.image_urls) ? d.image_urls.filter((x): x is string => typeof x === "string" && !/^https?:\/\//i.test(x)) : [];
    for (const id of images) {
      try { await appwrite(`/storage/buckets/${BUCKET}/files/${encodeURIComponent(id)}`, "DELETE"); }
      catch (error) { console.warn("Não foi possível eliminar ficheiro antigo", id, error); }
    }
    return true;
  });


const eventPayload = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(10).max(5000),
  category: z.string().max(80).optional(),
  image_url: z.string().url().max(1200).optional().or(z.literal("")),
  start_at: z.string().datetime(),
  end_at: z.string().datetime().optional().or(z.literal("")),
  location_name: z.string().trim().min(2).max(180),
  address: z.string().max(500).optional(),
  province: z.string().max(100).optional(),
  municipality: z.string().max(100).optional(),
  country_name: z.string().max(120).optional(),
  country_code: z.string().length(2).optional(),
  timezone: z.string().max(64).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

async function listEventRows(queries: string[]): Promise<Row[]> {
  const { endpoint, database } = config();
  const all: Row[] = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL(`${endpoint}/tablesdb/${database}/tables/events/rows`);
    url.searchParams.set("total", "false");
    url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [100] }));
    url.searchParams.append("queries[]", JSON.stringify({ method: "offset", values: [offset] }));
    for (const query of queries) url.searchParams.append("queries[]", query);
    const result = await appwrite(url.toString());
    const rows = Array.isArray(result.rows) ? result.rows as Row[] : [];
    all.push(...rows);
    if (rows.length < 100) break;
  }
  return all;
}

async function listEventVoteRows(queries: string[]): Promise<Row[]> {
  const { endpoint, database } = config();
  const all: Row[] = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL(`${endpoint}/tablesdb/${database}/tables/event_votes/rows`);
    url.searchParams.set("total", "false");
    url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [100] }));
    url.searchParams.append("queries[]", JSON.stringify({ method: "offset", values: [offset] }));
    for (const query of queries) url.searchParams.append("queries[]", query);
    const result = await appwrite(url.toString());
    const rows = Array.isArray(result.rows) ? result.rows as Row[] : [];
    all.push(...rows);
    if (rows.length < 100) break;
  }
  return all;
}

export const listPublicEvents = createServerFn({ method: "GET", strict: false })
  .validator(z.object({ jwt: z.string().min(10).optional() }))
  .handler(async ({ data }) => {
    const rows = await listEventRows([JSON.stringify({ method: "equal", attribute: "status", values: ["published"] })]);
    const userId = data.jwt ? await authorize(data.jwt) : null;
    const likedIds = new Set<string>();
    if (userId) {
      const votes = await listEventVoteRows([JSON.stringify({ method: "equal", attribute: "user_id", values: [userId] })]);
      for (const vote of votes) {
        const eventId = String(dataOf(vote).event_id ?? "");
        if (eventId) likedIds.add(eventId);
      }
    }
    return rows.map((row) => {
      const publicData = Object.fromEntries(
        Object.entries(dataOf(row)).filter(([key]) =>
          !["owner_id", "moderation_reasons", "moderation_reason", "moderated_by", "moderated_at"].includes(key),
        ),
      );
      return { id: row.$id, ...publicData, liked_by_me: likedIds.has(row.$id) };
    });
  });

function normalizeModerationText(value: string) {
  return value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

async function checkEventForAutoPublication(payload: z.infer<typeof eventPayload>) {
  const reasons: string[] = [];
  const start = new Date(payload.start_at);
  const now = Date.now();
  if (!Number.isFinite(start.getTime()) || start.getTime() < now - 60 * 60 * 1000) {
    reasons.push("Data do evento inválida ou já ultrapassada.");
  }
  if (start.getTime() > now + 548 * 24 * 60 * 60 * 1000) {
    reasons.push("Evento marcado para mais de 18 meses no futuro.");
  }
  const text = `${payload.title} ${payload.description}`;
  const links = (text.split("http://").length - 1) + (text.split("https://").length - 1);
  if (links > 2) reasons.push("Conteúdo contém excesso de ligações externas.");
  if ([...text].some((char, index) => char.trim() && text.slice(index, index + 10) === char.repeat(10))) reasons.push("Conteúdo contém sequências repetitivas suspeitas.");
  const normalizedTitle = normalizeModerationText(payload.title);
  const normalizedLocation = normalizeModerationText(payload.location_name);
  const startDay = start.toISOString().slice(0, 10);
  const candidates = await listEventRows([
    JSON.stringify({ method: "equal", attribute: "status", values: ["published"] }),
  ]);
  const duplicate = candidates.some((row) => {
    const d = dataOf(row);
    return normalizeModerationText(String(d.title ?? "")) === normalizedTitle
      && normalizeModerationText(String(d.location_name ?? "")) === normalizedLocation
      && String(d.start_at ?? "").slice(0, 10) === startDay;
  });
  if (duplicate) reasons.push("Possível evento duplicado na mesma data e local.");
  return { approved: reasons.length === 0, reasons };
}

export const createEvent = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), payload: eventPayload }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const p = data.payload;
    const now = new Date().toISOString();
    const moderation = await checkEventForAutoPublication(p);
    const status = moderation.approved ? "published" : "pending";
    const permissions = moderation.approved
      ? [`read("any")`]
      : [`read("user:${userId}")`];
    const created = await appwrite(`/tablesdb/${config().database}/tables/events/rows`, "POST", {
      rowId: crypto.randomUUID(),
      permissions,
      data: {
        owner_id: userId, title: p.title, description: p.description,
        category: p.category || "", image_url: p.image_url || "",
        start_at: p.start_at, end_at: p.end_at || null,
        location_name: p.location_name, address: p.address || "",
        province: p.province || "", municipality: p.municipality || "",
        country_name: p.country_name || "", country_code: p.country_code || "", timezone: p.timezone || "UTC",
        latitude: p.latitude, longitude: p.longitude,
        status, moderation_reasons: moderation.reasons,
        votes_count: 0, created_at: now, updated_at: now,
      },
    });
    return { id: String(created.$id ?? ""), status, reasons: moderation.reasons };
  });

function requireLocappAdmin(userId: string) {
  const allowed = (process.env.LOCAPP_ADMIN_USER_IDS || "").split(",").map((id) => id.trim()).filter(Boolean);
  if (!allowed.includes(userId)) throw new Error("Acesso reservado à administração da Locapp.");
}

export const listPendingEventsForAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10) }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    requireLocappAdmin(userId);
    const rows = await listEventRows([JSON.stringify({ method: "equal", attribute: "status", values: ["pending"] })]);
    return rows.map((row) => ({ id: row.$id, ...dataOf(row) }));
  });

export const moderateEvent = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), eventId: z.string().min(1), decision: z.enum(["approve", "reject"]), reason: z.string().trim().max(500).default("") }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    requireLocappAdmin(userId);
    const event = await appwrite(`/tablesdb/${config().database}/tables/events/rows/${encodeURIComponent(data.eventId)}`) as Row;
    if (String(dataOf(event).status) !== "pending") throw new Error("Este evento já não está pendente de revisão.");
    const ownerId = String(dataOf(event).owner_id ?? "");
    const approved = data.decision === "approve";
    await appwrite(`/tablesdb/${config().database}/tables/events/rows/${encodeURIComponent(data.eventId)}`, "PATCH", {
      permissions: approved ? [`read("any")`] : [`read("user:${ownerId}")`],
      data: {
        status: approved ? "published" : "rejected",
        moderation_reason: data.reason,
        moderated_by: userId,
        moderated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    });
    return { id: data.eventId, status: approved ? "published" : "rejected" };
  });

export const voteForEvent = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), eventId: z.string().min(1) }))
  .handler(async ({ data }) => {
    // Validate identity and load the event concurrently to remove one network round-trip.
    const [userId, event] = await Promise.all([
      authorize(data.jwt),
      appwrite(`/tablesdb/${config().database}/tables/events/rows/${encodeURIComponent(data.eventId)}`) as Promise<Row>,
    ]);
    if (String(dataOf(event).status) !== "published") throw new Error("Este evento não está disponível para votação.");

    const existingVotes = await listEventVoteRows([
      JSON.stringify({ method: "equal", attribute: "event_id", values: [data.eventId] }),
      JSON.stringify({ method: "equal", attribute: "user_id", values: [userId] }),
    ]);
    const now = new Date().toISOString();
    const currentCount = Math.max(0, Number(dataOf(event).votes_count ?? 0));
    let liked: boolean;

    if (existingVotes.length > 0) {
      await appwrite(`/tablesdb/${config().database}/tables/event_votes/rows/${encodeURIComponent(existingVotes[0].$id)}`, "DELETE");
      liked = false;
    } else {
      await appwrite(`/tablesdb/${config().database}/tables/event_votes/rows`, "POST", {
        rowId: crypto.randomUUID(),
        permissions: [`read("user:${userId}")`, `delete("user:${userId}")`],
        data: { event_id: data.eventId, user_id: userId, created_at: now },
      });
      liked = true;
    }

    const count = Math.max(0, currentCount + (liked ? 1 : -1));
    await appwrite(`/tablesdb/${config().database}/tables/events/rows/${encodeURIComponent(data.eventId)}`, "PATCH", {
      data: { votes_count: count, updated_at: now },
    });
    return { liked, votes_count: count };
  });

async function listRatingRows(queries: string[]): Promise<Row[]> {
  const { endpoint, database } = config();
  const url = new URL(`${endpoint}/tablesdb/${database}/tables/vendor_ratings/rows`);
  url.searchParams.append("queries[]", JSON.stringify({ method: "limit", values: [100] }));
  for (const query of queries) url.searchParams.append("queries[]", query);
  const result = await appwrite(url.toString());
  return Array.isArray(result.rows) ? result.rows as Row[] : [];
}

export const listVendorRatings = createServerFn({ method: "GET" })
  .validator(z.object({ vendorId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const rows = await listRatingRows([JSON.stringify({ method: "equal", attribute: "vendor_id", values: [data.vendorId] })]);
    const ratings = rows.map((row) => {
      const d = dataOf(row);
      return { id: row.$id, rating: Number(d.rating), comment: String(d.comment ?? ""), created_at: String(d.created_at ?? row.$createdAt ?? "") };
    });
    const average = ratings.length ? ratings.reduce((sum, item) => sum + item.rating, 0) / ratings.length : null;
    return { ratings, average, count: ratings.length };
  });

export const saveVendorRating = createServerFn({ method: "POST" })
  .validator(z.object({ jwt: z.string().min(10), vendorId: z.string().min(1), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(1000).default("") }))
  .handler(async ({ data }) => {
    const userId = await authorize(data.jwt);
    const vendor = await getRow("vendors", data.vendorId);
    if (!["approved", "verified"].includes(String(dataOf(vendor).verification_status ?? "").toLowerCase())) {
      throw new Error("Só é possível avaliar estabelecimentos publicados.");
    }
    const existing = await listRatingRows([
      JSON.stringify({ method: "equal", attribute: "vendor_id", values: [data.vendorId] }),
      JSON.stringify({ method: "equal", attribute: "user_id", values: [userId] }),
    ]);
    const now = new Date().toISOString();
    if (existing.length) {
      await appwrite(`/tablesdb/${config().database}/tables/vendor_ratings/rows/${encodeURIComponent(existing[0].$id)}`, "PATCH", { data: { rating: data.rating, comment: data.comment, updated_at: now } });
      return existing[0].$id;
    }
    const created = await appwrite(`/tablesdb/${config().database}/tables/vendor_ratings/rows`, "POST", {
      rowId: crypto.randomUUID(),
      permissions: [`read("any")`],
      data: { vendor_id: data.vendorId, user_id: userId, rating: data.rating, comment: data.comment, created_at: now, updated_at: now },
    });
    return String(created.$id ?? "");
  });
