import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { renderErrorPage } from "./lib/error-page";

const MOBILE_ORIGIN = "https://localhost";
const SERVER_ORIGIN = "https://locappv2.vercel.app";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",

  secFetchSite: (site, ctx) =>
    site === "same-origin" ||
    (site === "cross-site" &&
      ctx.request.headers.get("Origin") === MOBILE_ORIGIN),

  origin: (origin, ctx) =>
    origin === new URL(ctx.request.url).origin ||
    origin === MOBILE_ORIGIN,
});

const mobileServerFetch = async (
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> => {
  if (
    typeof window === "undefined" ||
    window.location.protocol !== "https:" ||
    window.location.hostname !== "localhost"
  ) {
    return fetch(input, init);
  }

  const rawUrl =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : input.url;

  const requestUrl = new URL(rawUrl, window.location.origin);

  if (!requestUrl.pathname.startsWith("/_serverFn/")) {
    return fetch(input, init);
  }

  const targetUrl = new URL(
    `${requestUrl.pathname}${requestUrl.search}`,
    SERVER_ORIGIN,
  );

  return fetch(targetUrl, {
    ...init,
    credentials: "omit",
  });
};

// O Appwrite autentica as operações privadas através de JWT validado nas server functions.
// Não instalar middleware de sessão Supabase nesta aplicação.
export const startInstance = createStart(() => ({
  requestMiddleware: [errorMiddleware, csrfMiddleware],
  serverFns: {
    fetch: mobileServerFetch,
  },
}));
