import { useCallback, useEffect, useRef, useState } from "react";
import LeafletMap from "./LeafletMap";
import { CarFront, Compass, Footprints, Loader2, MapPin, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LeafletMapProps, RouteOption } from "./map-types";
import { cn } from "@/lib/utils";
import { MARKER_ICON_SVG } from "./marker-icon-svg";
import { atmCashStatusLabel, formatDateTime } from "@/lib/locapp";
import { getDirections } from "@/lib/directions.functions";

const LUANDA_CENTER: [number, number] = [-8.8383, 13.2344];

type MapLibreMarker = {
  setLngLat(value: [number, number]): MapLibreMarker;
  addTo(map: MapLibreMap): MapLibreMarker;
  remove(): void;
  getElement(): HTMLElement;
};
type MapLibreMap = {
  on(event: string, callback: (...args: any[]) => void): void;
  off(event: string, callback: (...args: any[]) => void): void;
  remove(): void;
  resize(): void;
  addControl(control: unknown, position?: string): void;
  getZoom(): number;
  getBearing(): number;
  setBearing(value: number): void;
  flyTo(options: Record<string, unknown>): void;
  fitBounds(bounds: [[number, number], [number, number]], options?: Record<string, unknown>): void;
  addSource(id: string, source: Record<string, unknown>): void;
  getSource(id: string): { setData(data: Record<string, unknown>): void } | undefined;
  addLayer(layer: Record<string, unknown>): void;
  getLayer(id: string): unknown;
};
type MapLibreApi = {
  Map: new (options: Record<string, unknown>) => MapLibreMap;
  Marker: new (options?: Record<string, unknown>) => MapLibreMarker;
  NavigationControl: new (options?: Record<string, unknown>) => unknown;
};
declare global {
  interface Window {
    maplibregl?: MapLibreApi;
    __locappMapLibrePromise?: Promise<MapLibreApi>;
  }
}

// Reuse the original Locapp OpenStreetMap raster cartography so changing
// the rendering engine does not change the map's familiar visual appearance.
const MAP_STYLE = {
  version: 8,
  sources: {
    "locapp-original-map": {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      maxzoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    },
  },
  layers: [
    {
      id: "locapp-original-map",
      type: "raster",
      source: "locapp-original-map",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};
const SCRIPT_URL = "https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.js";
const CSS_URL = "https://unpkg.com/maplibre-gl@5.6.2/dist/maplibre-gl.css";

function loadMapLibre(): Promise<MapLibreApi> {
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (window.__locappMapLibrePromise) return window.__locappMapLibrePromise;
  window.__locappMapLibrePromise = new Promise((resolve, reject) => {
    // The map must not depend on a third-party CSS request to position its
    // WebGL canvas. If the CDN stylesheet is blocked, the map otherwise
    // initialises but its canvas can remain invisible/unstyled.
    if (!document.querySelector("style[data-locapp-maplibre-core]")) {
      const style = document.createElement("style");
      style.dataset.locappMaplibreCore = "true";
      style.textContent = `
        .maplibregl-map{position:relative;overflow:hidden;-webkit-tap-highlight-color:transparent;font:12px/20px sans-serif}
        .maplibregl-canvas{position:absolute;left:0;top:0}
        .maplibregl-canvas-container{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
        .maplibregl-canvas-container.maplibregl-interactive{cursor:grab;touch-action:pan-x pan-y}
        .maplibregl-canvas-container.maplibregl-interactive:active{cursor:grabbing}
        .maplibregl-control-container{position:absolute;inset:0;pointer-events:none}
        .maplibregl-ctrl-top-left,.maplibregl-ctrl-top-right,.maplibregl-ctrl-bottom-left,.maplibregl-ctrl-bottom-right{position:absolute;pointer-events:none;z-index:2}
        .maplibregl-ctrl-top-left{top:0;left:0}.maplibregl-ctrl-top-right{top:0;right:0}
        .maplibregl-ctrl-bottom-left{bottom:0;left:0}.maplibregl-ctrl-bottom-right{right:0;bottom:0}
        .maplibregl-ctrl{clear:both;pointer-events:auto;transform:translate(0,0)}
        .maplibregl-ctrl-group{border-radius:4px;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.1)}
        .maplibregl-ctrl-group button{display:block;width:29px;height:29px;border:0;background:transparent;cursor:pointer}
        .maplibregl-ctrl-attrib{background:rgba(255,255,255,.8);padding:0 5px;margin:0;font-size:10px}
        .maplibregl-marker{position:absolute;top:0;left:0;will-change:transform}
        .maplibregl-ctrl button .maplibregl-ctrl-icon{display:block;width:100%;height:100%}
      `;
      document.head.appendChild(style);
    }
    if (!document.querySelector('link[data-locapp-maplibre-css]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = CSS_URL;
      link.dataset.locappMaplibreCss = "true";
      document.head.appendChild(link);
    }
    const existing = document.querySelector<HTMLScriptElement>('script[data-locapp-maplibre]');
    const script = existing ?? document.createElement("script");
    const fail = () => reject(new Error("Não foi possível carregar o motor do mapa."));
    script.addEventListener("error", fail, { once: true });
    script.addEventListener("load", () => {
      if (window.maplibregl) resolve(window.maplibregl);
      else reject(new Error("O motor do mapa não ficou disponível."));
    }, { once: true });
    if (!existing) {
      script.src = SCRIPT_URL;
      script.async = true;
      script.dataset.locappMaplibre = "true";
      document.head.appendChild(script);
    }
  }).catch((error) => {
    window.__locappMapLibrePromise = undefined;
    throw error;
  });
  return window.__locappMapLibrePromise;
}

function markerElement(category?: string | null, active = false) {
  const root = document.createElement("button");
  root.type = "button";
  root.className = "locapp-map-marker" + (active ? " is-active" : "");
  root.setAttribute("aria-label", "Ver estabelecimento no mapa");
  const badge = document.createElement("span");
  badge.className = "locapp-map-marker-badge";
  badge.innerHTML = MARKER_ICON_SVG[category ?? ""] ?? MARKER_ICON_SVG.outros;
  root.appendChild(badge);
  return root;
}

function userElement() {
  const root = document.createElement("div");
  root.className = "locapp-map-user";
  root.innerHTML = '<span class="locapp-map-user-cone"></span><span class="locapp-map-user-dot"></span>';
  return root;
}

function routeCacheKey(route: NonNullable<LeafletMapProps["route"]>) {
  return ["locapp-route-v1", route.mode, ...route.from, ...route.to].join(":");
}

export default function MapLibreMap(props: LeafletMapProps) {
  const {
  markers = [],
  center = LUANDA_CENTER,
  zoom = 12,
  interactive = true,
  selectedId,
  onMarkerClick,
  userLocation,
  onLocateUser,
  fitToMarkers = false,
  onMapClick,
  className,
  route,
  onRouteInfo,
  onRouteModeChange,
  routeSelectedIndex = 0,
  onRouteOptions,
  pinMode = false,
  onTogglePin,
  customPin,
  } = props;
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const apiRef = useRef<MapLibreApi | null>(null);
  const markerRefs = useRef<MapLibreMarker[]>([]);
  const userMarkerRef = useRef<MapLibreMarker | null>(null);
  const customPinMarkerRef = useRef<MapLibreMarker | null>(null);
  const callbacks = useRef({ onMarkerClick, onMapClick, onRouteInfo, onRouteOptions });
  callbacks.current = { onMarkerClick, onMapClick, onRouteInfo, onRouteOptions };
  const [mapReady, setMapReady] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const routeKey = route ? routeCacheKey(route) : "";

  useEffect(() => {
    let disposed = false;
    let map: MapLibreMap | null = null;
    let observer: ResizeObserver | undefined;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    fallbackTimer = setTimeout(() => {
      if (!disposed) setUseFallback(true);
    }, 1800);
    loadMapLibre().then((api) => {
      if (disposed || !container.current) return;
      apiRef.current = api;
      map = new api.Map({
        container: container.current,
        style: MAP_STYLE,
        center: [center[1], center[0]],
        zoom,
        attributionControl: true,
        dragRotate: interactive,
        touchZoomRotate: interactive,
        doubleClickZoom: interactive,
        scrollZoom: interactive,
        dragPan: interactive,
        keyboard: interactive,
        maxZoom: 20,
        minZoom: 2,
        pitchWithRotate: false,
      });
      mapRef.current = map;
      if (interactive) map.addControl(new api.NavigationControl({ showCompass: false, showZoom: true }), "bottom-right");
      map.on("load", () => {
        if (disposed || !map) return;
        if (fallbackTimer) clearTimeout(fallbackTimer);
        map.addSource("locapp-routes", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({
          id: "locapp-route-line",
          type: "line",
          source: "locapp-routes",
          paint: {
            "line-color": ["get", "color"],
            "line-width": ["get", "width"],
            "line-opacity": ["get", "opacity"],
          },
          layout: { "line-cap": "round", "line-join": "round" },
        });
        setMapReady(true);
      });
      map.on("click", (event: any) => {
        callbacks.current.onMapClick?.(event.lngLat.lat, event.lngLat.lng);
      });
      map.on("error", (event: any) => {
        if (event?.error && !disposed) {
          setMapError("O mapa principal não conseguiu carregar. A activar o mapa alternativo…");
          // Tile/style failures can happen after MapLibre fires "load".
          // In that case the initial timeout has already been cleared, so
          // switch to Leaflet instead of leaving only the map background.
          setUseFallback(true);
        }
      });
      observer = new ResizeObserver(() => map?.resize());
      observer.observe(container.current);
    }).catch((error: unknown) => {
      if (!disposed) {
        setMapError(error instanceof Error ? error.message : "Não foi possível abrir o mapa.");
        setUseFallback(true);
      }
    });
    return () => {
      disposed = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      observer?.disconnect();
      markerRefs.current.forEach((marker) => marker.remove());
      markerRefs.current = [];
      userMarkerRef.current?.remove();
      customPinMarkerRef.current?.remove();
      customPinMarkerRef.current = null;
      map?.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // Map instance is created once per mounted map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;
    if (!map || !api || !mapReady) return;
    customPinMarkerRef.current?.remove();
    customPinMarkerRef.current = null;
    if (!customPin) return;
    const element = document.createElement("div");
    element.className = "locapp-custom-pin-marker";
    element.innerHTML = '<span style="display:block;width:22px;height:22px;border:3px solid #fff;border-radius:50% 50% 50% 0;background:#dc2626;transform:rotate(-45deg);box-shadow:0 2px 8px #0008"></span>';
    customPinMarkerRef.current = new api.Marker({ element, anchor: "bottom" })
      .setLngLat([customPin[1], customPin[0]])
      .addTo(map);
  }, [customPin, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;
    if (!map || !api || !mapReady) return;
    markerRefs.current.forEach((marker) => marker.remove());
    markerRefs.current = [];
    markers.forEach((item) => {
      const element = markerElement(item.category, item.id === selectedId);
      const marker = new api.Marker({ element, anchor: "bottom" })
        .setLngLat([item.lng, item.lat])
        .addTo(map);
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        callbacks.current.onMarkerClick?.(item.id);
      });
      const tooltip = document.createElement("span");
      tooltip.className = "locapp-map-tooltip";
      tooltip.textContent = item.title + (item.subtitle ? " · " + item.subtitle : "");
      if (item.category === "atm") {
        tooltip.textContent += " · " + atmCashStatusLabel(item.atmCashStatus ?? null);
        if (item.atmCashCheckedAt) tooltip.textContent += " · Confirmado: " + (formatDateTime(item.atmCashCheckedAt) ?? "");
      }
      element.appendChild(tooltip);
      markerRefs.current.push(marker);
    });
    const updateMarkerVisibility = () => {
      const currentZoom = map.getZoom();
      markerRefs.current.forEach((marker, index) => {
        const element = marker.getElement();
        element.style.display = currentZoom >= 15 || markers[index]?.id === selectedId ? "flex" : "none";
      });
    };
    map.on("zoom", updateMarkerVisibility);
    updateMarkerVisibility();
    if (fitToMarkers && markers.length) {
      if (markers.length > 1) {
        const lngs = markers.map((item) => item.lng);
        const lats = markers.map((item) => item.lat);
        map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 64, maxZoom: 14 });
      } else {
        map.flyTo({ center: [markers[0].lng, markers[0].lat], zoom: 15 });
      }
    }
    return () => map.off("zoom", updateMarkerVisibility);
  }, [markers, selectedId, fitToMarkers, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedId) return;
    const item = markers.find((marker) => marker.id === selectedId);
    if (item) map.flyTo({ center: [item.lng, item.lat], zoom: Math.max(map.getZoom(), 14), duration: 800 });
  }, [selectedId, markers, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    const api = apiRef.current;
    if (!map || !api || !mapReady) return;
    if (!userLocation) {
      userMarkerRef.current?.remove();
      userMarkerRef.current = null;
      return;
    }
    if (!userMarkerRef.current) {
      userMarkerRef.current = new api.Marker({ element: userElement(), anchor: "center" })
        .setLngLat([userLocation[1], userLocation[0]])
        .addTo(map);
    } else {
      userMarkerRef.current.setLngLat([userLocation[1], userLocation[0]]);
    }
  }, [userLocation, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const source = map.getSource("locapp-routes");
    if (!source) return;
    let cancelled = false;
    const setFeatures = (features: Record<string, unknown>[]) => source.setData({ type: "FeatureCollection", features });
    if (!route) {
      setFeatures([]);
      callbacks.current.onRouteOptions?.([]);
      setLoadingRoute(false);
      return;
    }
    const key = routeCacheKey(route);
    const load = async () => {
      setLoadingRoute(true);
      callbacks.current.onRouteInfo?.(null);
      try {
        let result: { routes: RouteOption[] } | null = null;
        try {
          const cached = sessionStorage.getItem(key);
          if (cached) {
            const parsed = JSON.parse(cached) as { expiresAt: number; result: { routes: RouteOption[] } };
            if (parsed.expiresAt > Date.now()) result = parsed.result;
            else sessionStorage.removeItem(key);
          }
        } catch { /* storage may be unavailable */ }
        if (!result) {
          result = await getDirections({ data: route });
          try { sessionStorage.setItem(key, JSON.stringify({ expiresAt: Date.now() + 5 * 60 * 1000, result })); } catch { /* storage may be unavailable */ }
        }
        if (cancelled) return;
        const options = result.routes.slice(0, 3);
        callbacks.current.onRouteOptions?.(options);
        const features = options.map((option, index) => ({
          type: "Feature",
          properties: {
            color: index === routeSelectedIndex ? "#1769d2" : "#79b5f5",
            width: index === routeSelectedIndex ? 7 : 4,
            opacity: index === routeSelectedIndex ? 1 : 0.62,
          },
          geometry: { type: "LineString", coordinates: option.coordinates.map(([lat, lng]) => [lng, lat]) },
        }));
        setFeatures(features);
        const active = options[routeSelectedIndex];
        if (active) {
          const lngs = active.coordinates.map((point) => point[1]);
          const lats = active.coordinates.map((point) => point[0]);
          map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 76, maxZoom: 17 });
          callbacks.current.onRouteInfo?.({ distanceM: active.distanceM, durationS: active.durationS });
        } else {
          callbacks.current.onRouteInfo?.(null, "Não foi possível encontrar um percurso para este destino.");
        }
      } catch (error) {
        if (cancelled) return;
        setFeatures([{
          type: "Feature",
          properties: { color: "#1769d2", width: 4, opacity: 0.9 },
          geometry: { type: "LineString", coordinates: [[route.from[1], route.from[0]], [route.to[1], route.to[0]]] },
        }]);
        callbacks.current.onRouteInfo?.(null, error instanceof Error ? error.message : "Não foi possível calcular a rota.");
      } finally {
        if (!cancelled) setLoadingRoute(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [routeKey, routeSelectedIndex, mapReady]);

  const toggleMode = useCallback(() => {
    if (route && onRouteModeChange) onRouteModeChange(route.mode === "foot" ? "driving" : "foot");
  }, [route, onRouteModeChange]);

  if (useFallback) return <LeafletMap {...props} />;

  return (
    <div className={cn("isolate", className?.match(/\b(absolute|fixed)\b/) ? null : "relative", className)}>
      <div ref={container} className="absolute inset-0" />
      {mapError && <div className="absolute left-3 top-3 z-[600] rounded-lg bg-background/95 px-3 py-2 text-xs text-destructive shadow">{mapError}</div>}
      {interactive && (
        <div className="absolute right-3 top-3 z-[500] flex flex-col gap-2">
          {onTogglePin && (
            <Button
              type="button"
              variant="glass"
              size="icon"
              className={cn("h-11 w-11 transition-colors", customPin ? "border-red-500 bg-red-600 text-white shadow-lg shadow-red-600/30 hover:bg-red-700 hover:text-white" : pinMode ? "border-blue-500 bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 hover:text-white" : "")}
              aria-label={customPin ? "Remover pin marcado" : pinMode ? "Cancelar colocação do pin" : "Marcar pin no mapa"}
              title={customPin ? "Remover pin" : pinMode ? "Cancelar colocação" : "Marcar pin"}
              aria-pressed={Boolean(pinMode || customPin)}
              onClick={onTogglePin}
            ><MapPin /></Button>
          )}
          <Button variant="glass" size="icon" aria-label="Rodar mapa" title="Rodar mapa" onClick={() => {
            const map = mapRef.current;
            if (map) map.setBearing((map.getBearing() + 45) % 360);
          }}><RotateCw /></Button>
          <Button variant="glass" size="icon" aria-label="Ir para a minha localização" title="A minha localização" onClick={() => {
            onLocateUser?.();
            if (userLocation) mapRef.current?.flyTo({ center: [userLocation[1], userLocation[0]], zoom: Math.max(mapRef.current.getZoom(), 16), duration: 800 });
          }}><Compass /></Button>
          {route && onRouteModeChange && (
            <Button type="button" variant="glass" size="icon" aria-label={route.mode === "foot" ? "Mudar para automóvel" : "Mudar para pedestre"} title={route.mode === "foot" ? "Pedestre · mudar para automóvel" : "Automóvel · mudar para pedestre"} onClick={toggleMode}>
              {route.mode === "foot" ? <Footprints /> : <CarFront />}
            </Button>
          )}
        </div>
      )}
      {(loadingRoute || !mapReady) && <div className="pointer-events-none absolute inset-0 z-[490] flex items-center justify-center" role="status" aria-label={loadingRoute ? "A calcular percurso" : "A abrir o mapa"}><div className="rounded-full bg-background/85 p-3 shadow-lg backdrop-blur-sm"><Loader2 className="h-9 w-9 animate-spin text-primary" /></div></div>}
    </div>
  );
}
