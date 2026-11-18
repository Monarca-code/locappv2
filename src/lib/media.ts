import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const MEDIA_BUCKET = "locapp-media";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function uploadImage(userId: string, file: File, folder: "produtos" | "empresa") {
  if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" não é uma imagem.`);
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`"${file.name}" tem mais de 5 MB.`);
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Não foi possível carregar a imagem.");
  return path;
}

/** Signed URLs for stored paths (https URLs pass through). */
export function useSignedUrls(paths: string[]) {
  const key = [...new Set(paths.filter(Boolean))].sort();
  return useQuery({
    queryKey: ["signed", key],
    enabled: key.length > 0,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const map: Record<string, string> = {};
      const toSign = key.filter((p) => !/^https?:\/\//i.test(p));
      for (const p of key) if (/^https?:\/\//i.test(p)) map[p] = p;
      if (toSign.length) {
        const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(toSign, 60 * 60);
        for (const d of data ?? []) if (d.path && d.signedUrl) map[d.path] = d.signedUrl;
      }
      return map;
    },
  });
}
