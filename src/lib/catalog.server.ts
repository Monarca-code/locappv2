import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

/** Server-side read-only client using the publishable key (RLS applies as anon). */
export function createPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend configuration missing");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const MEDIA_BUCKET = "locapp-media";

/** Converts stored storage paths into signed URLs (https URLs pass through). */
export async function signMediaPaths(
  client: ReturnType<typeof createPublicClient>,
  paths: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const toSign = [...new Set(paths.filter((p) => p && !/^https?:\/\//i.test(p)))];
  for (const p of paths) if (p && /^https?:\/\//i.test(p)) map.set(p, p);
  if (!toSign.length) return map;
  const { data } = await client.storage.from(MEDIA_BUCKET).createSignedUrls(toSign, 60 * 60 * 6);
  for (const item of data ?? []) {
    if (item.path && item.signedUrl) {
      // Return a path relative to the backend origin; the browser prefixes its public URL.
      const idx = item.signedUrl.indexOf("/storage/v1/");
      map.set(item.path, idx >= 0 ? item.signedUrl.slice(idx) : item.signedUrl);
    }
  }
  return map;
}
