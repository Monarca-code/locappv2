import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const aiSearch = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ query: z.string().trim().min(2).max(1000) }).parse(input))
  .handler(async ({ data }) => {
    const { runAiSearch, AiSearchError } = await import("./ai-search.server");
    try {
      return { ok: true as const, ...(await runAiSearch(data.query)) };
    } catch (err) {
      if (err instanceof AiSearchError) return { ok: false as const, error: err.message, code: err.code };
      console.error(err);
      return { ok: false as const, error: "Ocorreu um erro inesperado. Tente novamente.", code: "unavailable" as const };
    }
  });
