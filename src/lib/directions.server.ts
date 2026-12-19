type RouteRequest = { from: [number, number]; to: [number, number]; mode: "foot" | "driving" };
type RouteOption = { distanceM: number; durationS: number; coordinates: [number, number][] };
type CachedResult = { expiresAt: number; result: { routes: RouteOption[] } };

const CACHE_TTL_MS = 5 * 60 * 1000;
const MIN_REQUEST_INTERVAL_MS = 1_100;
const routeCache = new Map<string, CachedResult>();
let lastUpstreamRequestAt = 0;

function keyOf(input: RouteRequest) {
  return [input.mode, ...input.from.map((n) => n.toFixed(5)), ...input.to.map((n) => n.toFixed(5))].join(":");
}

/**
 * Uses the community FOSSGIS OSRM servers. They provide worldwide car and
 * pedestrian routing from OpenStreetMap data without an API key.
 * Keep requests user-triggered, cached, and below the published 1 req/sec limit.
 */
export async function calculateDirections(input: RouteRequest): Promise<{ routes: RouteOption[] }> {
  const key = keyOf(input);
  const cached = routeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.result;

  const now = Date.now();
  const waitMs = MIN_REQUEST_INTERVAL_MS - (now - lastUpstreamRequestAt);
  if (waitMs > 0) {
    throw new Error("Aguarde um instante antes de pedir outra rota.");
  }

  const service = input.mode === "foot" ? "routed-foot" : "routed-car";
  const coordinates = [input.from, input.to]
    .map(([lat, lng]) => `${lng},${lat}`)
    .join(";");
  const url = `https://routing.openstreetmap.de/${service}/route/v1/driving/${coordinates}?alternatives=3&overview=full&geometries=geojson&steps=false`;

  lastUpstreamRequestAt = now;
  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Locapp/1.0 (https://locappv2.vercel.app; map routing)",
    },
    signal: AbortSignal.timeout(18_000),
  });

  if (response.status === 429) {
    throw new Error("O serviço comunitário de rotas está temporariamente ocupado. Tente novamente mais tarde.");
  }
  if (!response.ok) {
    throw new Error("Não foi possível calcular a rota neste momento (código " + response.status + ").");
  }

  const payload = await response.json() as {
    code?: string;
    message?: string;
    routes?: Array<{
      distance?: number;
      duration?: number;
      geometry?: { coordinates?: [number, number][] };
    }>;
  };

  if (payload.code !== "Ok") {
    throw new Error(payload.message || "Não foi encontrado um percurso para este destino.");
  }

  const routes = (payload.routes ?? []).slice(0, 3).flatMap((route) => {
    const coordinates = route.geometry?.coordinates;
    if (!coordinates?.length || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) return [];
    return [{
      distanceM: route.distance as number,
      durationS: route.duration as number,
      coordinates: coordinates.map(([lng, lat]) => [lat, lng] as [number, number]),
    }];
  });

  if (!routes.length) throw new Error("Não foi encontrado um percurso para este destino.");

  const result = { routes };
  routeCache.set(key, { expiresAt: now + CACHE_TTL_MS, result });
  if (routeCache.size > 500) {
    for (const [cacheKey, value] of routeCache) {
      if (value.expiresAt <= now) routeCache.delete(cacheKey);
    }
    while (routeCache.size > 500) {
      const oldestKey = routeCache.keys().next().value;
      if (!oldestKey) break;
      routeCache.delete(oldestKey);
    }
  }
  return result;
}
