type RouteRequest = { from: [number, number]; to: [number, number]; mode: "foot" | "driving" };
type RouteOption = { distanceM: number; durationS: number; coordinates: [number, number][] };
type CachedResult = { expiresAt: number; result: { routes: RouteOption[] } };

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_REQUESTS_PER_MINUTE = 35;
const routeCache = new Map<string, CachedResult>();
const requestWindows = new Map<string, { startedAt: number; count: number }>();

function keyOf(input: RouteRequest) {
  return [input.mode, ...input.from.map((n) => n.toFixed(5)), ...input.to.map((n) => n.toFixed(5))].join(":");
}

export async function calculateDirections(input: RouteRequest): Promise<{ routes: RouteOption[] }> {
  const key = keyOf(input);
  const cached = routeCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.result;

  const apiKey = process.env.OPENROUTESERVICE_API_KEY;
  if (!apiKey) throw new Error("O serviço de rotas ainda não está configurado. A chave do OpenRouteService deve ser adicionada ao servidor.");

  // Best-effort protection per server instance. A global daily quota needs a persistent counter.
  const now = Date.now();
  const window = requestWindows.get("global");
  if (window && now - window.startedAt < 60_000 && window.count >= MAX_REQUESTS_PER_MINUTE) {
    throw new Error("O serviço de rotas atingiu o limite temporário. Aguarde um minuto e tente novamente.");
  }
  if (!window || now - window.startedAt >= 60_000) requestWindows.set("global", { startedAt: now, count: 1 });
  else requestWindows.set("global", { ...window, count: window.count + 1 });

  const profile = input.mode === "foot" ? "foot-walking" : "driving-car";
  const response = await fetch("https://api.heigit.org/openrouteservice/v2/directions/" + profile + "/geojson", {
    method: "POST",
    headers: { Authorization: apiKey, "Content-Type": "application/json", Accept: "application/geo+json, application/json" },
    body: JSON.stringify({
      coordinates: [[input.from[1], input.from[0]], [input.to[1], input.to[0]]],
      instructions: false,
      alternative_routes: { target_count: 3, weight_factor: 1.4, share_factor: 0.6 },
    }),
    signal: AbortSignal.timeout(18_000),
  });

  if (response.status === 429) throw new Error("O limite de pedidos de rotas foi atingido. Tente novamente mais tarde ou abra o percurso no Google Maps.");
  if (response.status === 401 || response.status === 403) throw new Error("A chave do serviço de rotas é inválida ou não tem autorização.");
  if (!response.ok) throw new Error("Não foi possível calcular a rota neste momento (código " + response.status + ").");

  const payload = await response.json() as { features?: Array<{ geometry?: { coordinates?: [number, number][] }; properties?: { summary?: { distance?: number; duration?: number } } }> };
  const routes = (payload.features ?? []).slice(0, 3).flatMap((feature) => {
    const coordinates = feature.geometry?.coordinates;
    const summary = feature.properties?.summary;
    if (!coordinates?.length || !summary || !Number.isFinite(summary.distance) || !Number.isFinite(summary.duration)) return [];
    return [{ distanceM: summary.distance as number, durationS: summary.duration as number, coordinates: coordinates.map(([lng, lat]) => [lat, lng] as [number, number]) }];
  });
  if (!routes.length) throw new Error("Não foi encontrado um percurso para este destino.");
  const result = { routes };
  routeCache.set(key, { expiresAt: now + CACHE_TTL_MS, result });
  if (routeCache.size > 500) {
    for (const [cacheKey, value] of routeCache) if (value.expiresAt <= now) routeCache.delete(cacheKey);
    while (routeCache.size > 500) routeCache.delete(routeCache.keys().next().value as string);
  }
  return result;
}
