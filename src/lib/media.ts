import { useQuery } from "@tanstack/react-query";

export const MEDIA_BUCKET = "6af0b2160005f9e0a921";
export const MAX_IMAGE_BYTES = 5_000_000;
const endpoint = (import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined)?.replace(/\/+$/, "") || "https://fra.cloud.appwrite.io/v1";
const projectId = (import.meta.env.VITE_APPWRITE_PROJECT_ID as string | undefined) || "6ab3b4f60024bedabd55";

function appwriteHeaders(): HeadersInit {
  return { "X-Appwrite-Project": projectId };
}

function hasValidImageSignature(bytes: Uint8Array, extension: string): boolean {
  if (extension === "jpg" || extension === "jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (extension === "png") {
    return bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value);
  }
  if (extension === "gif") {
    return bytes.length >= 6 && String.fromCharCode(...bytes.slice(0, 6)).match(/^GIF8[79]a$/) !== null;
  }
  if (extension === "webp") {
    return bytes.length >= 12
      && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

export async function uploadImage(_userId: string, file: File, folder: "produtos" | "empresa") {
  if (!file.type.startsWith("image/")) throw new Error(`"${file.name}" não é uma imagem.`);
  if (file.size > MAX_IMAGE_BYTES) throw new Error(`"${file.name}" tem mais de 5 MB.`);
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!extension || !["jpg", "jpeg", "png", "webp", "gif"].includes(extension)) {
    throw new Error("Formato não suportado. Use JPG, PNG, WEBP ou GIF.");
  }
  const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!hasValidImageSignature(signature, extension)) {
    throw new Error("O conteúdo do ficheiro não corresponde ao formato da imagem.");
  }
  const id = `${folder === "produtos" ? "p" : "e"}${crypto.randomUUID().replaceAll("-", "").slice(0, 35)}`;
  const form = new FormData();
  form.append("fileId", id);
  form.append("file", file, file.name);
  form.append("permissions[]", `read("any")`);
  const response = await fetch(`${endpoint}/storage/buckets/${MEDIA_BUCKET}/files`, {
    method: "POST", headers: appwriteHeaders(), credentials: "include", body: form,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof result.message === "string" ? result.message : "Não foi possível carregar a imagem.");
  return String(result.$id ?? id);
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
