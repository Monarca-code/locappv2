import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}


const MOBILE_ORIGIN = "https://localhost";

function isMobileServerFn(request: Request): boolean {
  const url = new URL(request.url);

  return (
    url.pathname.startsWith("/_serverFn/") &&
    request.headers.get("Origin") === MOBILE_ORIGIN
  );
}

function addCorsHeaders(response: Response): Response {
  const headers = new Headers(response.headers);

  headers.set("Access-Control-Allow-Origin", MOBILE_ORIGIN);
  headers.set("Access-Control-Allow-Credentials", "true");
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type, X-TSR-ServerFn, Accept",
  );
  headers.set("Access-Control-Max-Age", "86400");
  headers.set(
    "Access-Control-Expose-Headers",
    "X-Tss-Serialized, X-Tss-Raw-Response",
  );
  headers.append("Vary", "Origin");

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function addSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "geolocation=(self), microphone=(self), camera=()");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

// Hosting compresses every response at the edge. Never compress a body (gzip, brotli,
// CompressionStream) or set content-encoding here or in a server route: the body gets encoded
// twice and renders garbled.
export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const mobileRpc = isMobileServerFn(request);

    if (mobileRpc && request.method === "OPTIONS") {
      const requestedMethod = request.headers.get(
        "Access-Control-Request-Method",
      );
      const requestedHeaders = (
        request.headers.get("Access-Control-Request-Headers") ?? ""
      )
        .split(",")
        .map((header) => header.trim().toLowerCase())
        .filter(Boolean);

      const allowedHeaders = new Set([
        "content-type",
        "x-tsr-serverfn",
        "accept",
      ]);
      const validMethod =
        requestedMethod === "GET" || requestedMethod === "POST";
      const validHeaders = requestedHeaders.every((header) =>
        allowedHeaders.has(header),
      );

      if (!validMethod || !validHeaders) {
        return addCorsHeaders(
          new Response("Preflight CORS não autorizado.", { status: 403 }),
        );
      }

      return addCorsHeaders(new Response(null, { status: 204 }));
    }

    try {
      const handler = await getServerEntry();
      let response = await handler.fetch(request, env, ctx);
      response = await normalizeCatastrophicSsrResponse(response);

      response = addSecurityHeaders(response);\n      return mobileRpc ? addCorsHeaders(response) : response;
    } catch (error) {
      console.error(error);

      const response = new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });

      const securedResponse = addSecurityHeaders(response);\n      return mobileRpc ? addCorsHeaders(securedResponse) : securedResponse;
    }
  },
};
