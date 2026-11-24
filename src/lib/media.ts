import { useQuery } from "@tanstack/react-query";

export const MEDIA_BUCKET = "6af0b2160005f9e0a921";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const endpoint = (import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined)?.replace(/\/+$/, "") || "https://fra.cloud.appwrite.io/v1";
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID as string | undefined;

function appwriteHeaders(): HeadersInit {
  if (!projectId) throw new Error("VITE_APPWRITE_PROJECT_ID não está configurado.");
  return { "X-Appwrite-Project": projectId };
}

export async function uploadImage(userId: string, file: File, folder: "produtos" | "empresa") {
  if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" não é uma imagem.`);
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`"${file.name}" tem mais de 5 MB.`);
  const id = crypto.randomUUID();
  const form = new FormData();
  form.append("fileId", id);
  form.append("file", file, file.name);
  form.append("permissions[]", `read("any")`);
  form.append("permissions[]", `delete("user:${userId}")`);
  const response = await fetch(`${endpoint}/storage/buckets/${MEDIA_BUCKET}/files`, {
    method: "POST", headers: appwriteHeaders(), credentials: "include", body: form,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Não foi possível carregar a imagem.");
  return String(result.$id ?? id);
}

export async function deleteImages(fileIds: string[]) {
  for (const id of fileIds) {
    if (!id || /^https?:\/\//i.test(id)) continue;
    const response = await fetch(`${endpoint}/storage/buckets/${MEDIA_BUCKET}/files/${encodeURIComponent(id)}`, {
      method: "DELETE", headers: appwriteHeaders(), credentials: "include",
    });
    if (!response.ok && response.status !== 404) throw new Error("Não foi possível eliminar uma imagem.");
  }
}

/** Public view URLs for Appwrite file IDs. Existing absolute URLs pass through unchanged. */
export function useSignedUrls(paths: string[]) {
  const key = [...new Set(paths.filter(Boolean))].sort();
  return useQuery({
    queryKey: ["appwrite-media", key],
    enabled: key.length > 0,
    staleTime: 30 * 60_000,
    queryFn: async () => {
      const map: Record<string, string> = {};
      for (const value of key) {
        if (/^https?:\/\//i.test(value)) map[value] = value;
        else {
          const url = new URL(`${endpoint}/storage/buckets/${MEDIA_BUCKET}/files/${encodeURIComponent(value)}/view`);
          url.searchParams.set("project", projectId ?? "");
          map[value] = url.toString();
        }
      }
      return map;
    },
  });
}
