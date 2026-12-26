import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet-rotate";
import "leaflet/dist/leaflet.css";
import { CarFront, Compass, Footprints, MapPin, Minus, Plus, RotateCw, Route as RouteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LeafletMapProps, RouteOption } from "./map-types";
import { cn } from "@/lib/utils";
import { MARKER_ICON_SVG } from "./marker-icon-svg";
import { DEFAULT_MAP_CENTER } from "@/lib/locapp";
import { atmCashStatusLabel, formatDateTime } from "@/lib/locapp";

const ESTABLISHMENT_MARKERS_MIN_ZOOM = 15;

const pinIcon = (active: boolean, category?: string | null) =>
  L.divIcon({
    className: "locapp-pin",
    html: `<span class="locapp-pin-ring"${active ? "" : ' style="display:none"'}></span><span class="locapp-pin-badge">${MARKER_ICON_SVG[category ?? ""] ?? MARKER_ICON_SVG["outros"]}</span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

const meIcon = () =>
  L.divIcon({
    className: "locapp-me-marker",
    html: '<svg class="locapp-me-svg" viewBox="0 0 96 96" width="96" height="96" aria-hidden="true"><path class="locapp-me-cone" d="M48 48 L20 2 A54 54 0 0 1 76 2 Z" fill="#2583e8" fill-opacity="0.42" stroke="#2583e8" stroke-opacity="0.18" stroke-width="1"/><circle cx="48" cy="48" r="8" fill="var(--success)" stroke="var(--background)" stroke-width="4"/></svg>',
    iconSize: [96, 96],
    iconAnchor: [48, 48],
  });

function distanceMeters(a: [number, number], b: [number, number]) {
  const radians = (value: number) => value * Math.PI / 180;
  const dLat = radians(b[0] - a[0]);
  const dLng = radians(b[1] - a[1]);
  const lat1 = radians(a[0]);
  const lat2 = radians(b[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export default function LeafletMap({
  markers = [],
  center = DEFAULT_MAP_CENTER,
  zoom = 1.5,
  interactive = true,
  selectedId,
  onMarkerClick,
  userLocation,
  onOrientationMessage,
  onLocateUser,
  onStartRoute,
  pinMode = false,
  onTogglePin,
  fitToMarkers = false,
  onMapClick,
  customPin,
  className,
  route,
  onRouteInfo,
  onRouteModeChange,
  routeSelectedIndex = 0,
  onRouteOptions,
}: LeafletMapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const meLayer = useRef<L.LayerGroup | null>(null);
  const meMarkerRef = useRef<L.Marker | null>(null);
  const hasCenteredOnUserRef = useRef(false);
  const recenterOnNextFixRef = useRef(false);
  const clickRef = useRef(onMarkerClick);
  clickRef.current = onMarkerClick;
  const mapClickRef = useRef(onMapClick);
  mapClickRef.current = onMapClick;
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const routeLayer = useRef<L.LayerGroup | null>(null);
  const customPinLayer = useRef<L.LayerGroup | null>(null);
  const routeHasBeenFramedRef = useRef(false);
  const routeInfoRef = useRef(onRouteInfo);
  routeInfoRef.current = onRouteInfo;
  const userMoved = useRef(false);
  const [bearing, setBearing] = useState(0);
  const paintConeRef = useRef<() => void>(() => {});
  const hasRoute = Boolean(route);
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, {
      center,
      zoom,
      zoomControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      keyboard: interactive,
      attributionControl: true,
      rotate: interactive,
      touchRotate: interactive,
      rotateControl: false,
      shiftKeyRotate: false,
    });
    // Primary OSM tiles with an automatic Carto fallback. A tile-server outage
    // must not leave the whole map blank.
    const primaryTiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      maxNativeZoom: 19,
      detectRetina: false,
      updateWhenIdle: true,
      keepBuffer: 3,
      className: "locapp-tiles",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    let tileErrors = 0;
    let usingFallbackTiles = false;
    primaryTiles.on("tileerror", () => {
      tileErrors += 1;
      if (usingFallbackTiles || tileErrors < 3) return;
      usingFallbackTiles = true;
      m.removeLayer(primaryTiles);
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        maxZoom: 20,
        detectRetina: true,
        updateWhenIdle: true,
        keepBuffer: 3,
        className: "locapp-tiles",
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(m);
    });
    m.on("click", (e: L.LeafletMouseEvent) => mapClickRef.current?.(e.latlng.lat, e.latlng.lng));
    layer.current = L.layerGroup().addTo(m);
    const syncMarkerVisibility = () => {
      const markerLayer = layer.current;
      if (!markerLayer) return;
      if (m.getZoom() >= ESTABLISHMENT_MARKERS_MIN_ZOOM) {
        if (!m.hasLayer(markerLayer)) markerLayer.addTo(m);
      } else if (m.hasLayer(markerLayer)) {
        m.removeLayer(markerLayer);
      }
    };
    m.on("zoomend", syncMarkerVisibility);
    syncMarkerVisibility();
    meLayer.current = L.layerGroup().addTo(m);
    routeLayer.current = L.layerGroup().addTo(m);
    customPinLayer.current = L.layerGroup().addTo(m);
    map.current = m;
    m.on("rotate", () => {
      userMoved.current = true;
      setBearing(Math.round(m.getBearing()));
      requestAnimationFrame(() => paintConeRef.current());
    });
    m.on("dragstart", () => (userMoved.current = true));
    el.current.addEventListener("wheel", () => (userMoved.current = true), { passive: true });
    const ro = new ResizeObserver(() => {
      m.invalidateSize({ pan: false });
      if (boundsRef.current && !userMoved.current) m.fitBounds(boundsRef.current, { padding: [60, 60], maxZoom: 14 });
    });
    ro.observe(el.current);
    // Fullscreen dialogs can finish their first layout one frame after mount.
    requestAnimationFrame(() => m.invalidateSize({ pan: false }));
    return () => {
      ro.disconnect();
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    const g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    for (const mk of markers) {
      const active = mk.id === selectedId;
      const marker = L.marker([mk.lat, mk.lng], { icon: pinIcon(active || markers.length <= 6, mk.category), zIndexOffset: active ? 1000 : 0 });
      marker.bindTooltip(
        `<strong>${escapeHtml(mk.title)}</strong>${mk.subtitle ? `<br/><span>${escapeHtml(mk.subtitle)}</span>` : ""}${mk.category === "atm" ? `<br/><span>${escapeHtml(atmCashStatusLabel(mk.atmCashStatus ?? null))}</span>${mk.atmCashCheckedAt ? `<br/><small>Confirmado: ${escapeHtml(formatDateTime(mk.atmCashCheckedAt, mk.timezone) ?? "")}</small>` : ""}` : ""}`,
        { direction: "top", offset: [0, -14] },
      );
      marker.on("click", () => clickRef.current?.(mk.id));
      marker.addTo(g);
      pts.push([mk.lat, mk.lng]);
    }
    boundsRef.current = fitToMarkers && pts.length > 1 ? L.latLngBounds(pts) : null;
  }, [markers, selectedId, fitToMarkers]);

  // Initial framing depends only on the available places, never on pin/selection
  // state. Toggling the temporary pin must not reset the user's map viewport.
  useEffect(() => {
    const m = map.current;
    if (!m || !fitToMarkers) return;
    if (markers.length > 1) {
      const points = markers.map((item) => [item.lat, item.lng] as [number, number]);
      m.fitBounds(L.latLngBounds(points), { padding: [60, 60], maxZoom: 14 });
    } else if (markers.length === 1) {
      m.setView([markers[0].lat, markers[0].lng], 15);
    } else {
      m.setView(center, zoom);
    }
  }, [markers, fitToMarkers, center, zoom]);

  useEffect(() => {
    const m = map.current;
    if (!m || !selectedId || hasRoute) return;
    const mk = markers.find((x) => x.id === selectedId);
    if (mk) {
      userMoved.current = true;
      m.flyTo([mk.lat, mk.lng], Math.max(m.getZoom(), ESTABLISHMENT_MARKERS_MIN_ZOOM), { duration: 0.8 });
    }
  }, [selectedId, markers, hasRoute]);

  useEffect(() => {
    const g = customPinLayer.current;
    if (!g) return;
    g.clearLayers();
    if (!customPin) return;
    const pin = L.marker(customPin, {
      icon: L.divIcon({
        className: "locapp-custom-pin",
        html: '<span style="display:block;width:22px;height:22px;border:3px solid #fff;border-radius:50% 50% 50% 0;background:#1769d2;transform:rotate(-45deg);box-shadow:0 2px 8px #0008"></span>',
        iconSize: [30, 30],
        iconAnchor: [15, 26],
      }),
      title: "Destino marcado",
      zIndexOffset: 2500,
    }).addTo(g);
    pin.bindTooltip("Destino marcado", { direction: "top", offset: [0, -20] });
  }, [customPin]);

  useEffect(() => {
    const m = map.current;
    const g = meLayer.current;
    if (!m || !g) return;
    if (!userLocation) {
      if (meMarkerRef.current) {
        g.removeLayer(meMarkerRef.current);
        meMarkerRef.current = null;
      }
      hasCenteredOnUserRef.current = false;
      return;
    }
    // Keep one marker mounted while GPS samples arrive: no flicker and no detached cone.
    if (meMarkerRef.current) {
      meMarkerRef.current.setLatLng(userLocation);
      if (recenterOnNextFixRef.current) {
        recenterOnNextFixRef.current = false;
        m.flyTo(userLocation, Math.max(m.getZoom(), 16), { duration: 0.8 });
      }
      return;
    }
    const marker = L.marker(userLocation, {
      icon: meIcon(), title: "A sua posição", alt: "A sua posição", zIndexOffset: 2000,
    }).addTo(g);
    meMarkerRef.current = marker;
    marker.on("click", (event) => {
      L.DomEvent.stopPropagation(event);
    });
    marker.once("remove", () => {
      meMarkerRef.current = null;
    });
    // Only the first GPS fix recentres the map. Subsequent fixes move the marker only.
    if (!hasCenteredOnUserRef.current && !hasRoute) {
      hasCenteredOnUserRef.current = true;
      m.flyTo(userLocation, Math.max(m.getZoom(), 15), { duration: 0.8 });
    }
  }, [userLocation, hasRoute]);

  // Live compass heading drawn as a light cone around the user's dot.
  const headingRef = useRef<number | null>(null);
  const paintCone = useCallback(() => {
    const cone = meMarkerRef.current?.getElement()?.querySelector<SVGPathElement>(".locapp-me-cone");
    if (!cone) return;
    // Rotate the directional sector around the exact GPS coordinate (48,48).
    if (headingRef.current != null) {
      const mapBearing = map.current?.getBearing() ?? 0;
      const angle = (headingRef.current - mapBearing + 360) % 360;
      cone.setAttribute("transform", `rotate(${angle} 48 48)`);
      orientationMessageRef.current?.(null);
    }
  }, []);
  const orientationMessageRef = useRef(onOrientationMessage);
  orientationMessageRef.current = onOrientationMessage;
  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      const ios = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      let h: number | null = null;
      if (typeof ios === "number" && Number.isFinite(ios)) {
        h = ios;
      } else if (e.alpha != null && Number.isFinite(e.alpha) && (e.absolute || e.type === "deviceorientationabsolute")) {
        h = 360 - e.alpha;
      }
      // Never interpret relative alpha as geographic north: that can point users in the wrong direction.
      if (h == null) return;
      const so = (screen.orientation?.angle ?? 0) as number;
      headingRef.current = (h + so + 360) % 360;
      paintCone();
    };
    window.addEventListener("deviceorientationabsolute", onOrient as EventListener);
    window.addEventListener("deviceorientation", onOrient as EventListener);
    return () => {
      window.removeEventListener("deviceorientationabsolute", onOrient as EventListener);
      window.removeEventListener("deviceorientation", onOrient as EventListener);
    };
  }, [paintCone]);
  useEffect(() => {
    paintCone();
    if (!userLocation) return;
    // The cone is rendered by default whenever the GPS marker is mounted.
    if (headingRef.current !== null) {
      orientationMessageRef.current?.(null);
      return;
    }
    orientationMessageRef.current?.("Localização obtida. A aguardar a bússola do dispositivo…");
    const timer = window.setTimeout(() => {
      if (headingRef.current === null) {
        orientationMessageRef.current?.("O Chrome não enviou dados da bússola. Confirme Sensores de movimento nas permissões deste site e reabra o mapa.");
      }
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [bearing, userLocation]);

  // Keep the route origin stable while GPS jitter stays below 10 metres.
  const lastRouteOriginRef = useRef<[number, number] | null>(null);
  if (!route) {
    lastRouteOriginRef.current = null;
  } else if (!lastRouteOriginRef.current || distanceMeters(lastRouteOriginRef.current, route.from) >= 10) {
    lastRouteOriginRef.current = route.from;
  }
  const stableRoute = route && lastRouteOriginRef.current
    ? { ...route, from: lastRouteOriginRef.current }
    : null;
  const routeKey = stableRoute ? `${stableRoute.from.join(",")};${stableRoute.to.join(",")};${stableRoute.mode}` : "";
  const routeLinesRef = useRef<L.Polyline[]>([]);
  const routeOptionsRef = useRef<RouteOption[]>([]);
  const routeCacheRef = useRef(new Map<string, RouteOption[]>());
  const routeSelectedIndexRef = useRef(routeSelectedIndex);
  routeSelectedIndexRef.current = routeSelectedIndex;
  useEffect(() => {
    const m = map.current;
    const g = routeLayer.current;
    if (!m || !g) return;
    let cancelled = false;
    const controller = new AbortController();

    if (!stableRoute) {
      routeHasBeenFramedRef.current = false;
      g.clearLayers();
      routeLinesRef.current = [];
      routeOptionsRef.current = [];
      onRouteOptions?.([]);
      routeInfoRef.current?.(null);
      return;
    }

    const drawRoutes = (options: RouteOption[]) => {
      if (cancelled) return;
      const nextLayer = L.layerGroup();
      const nextLines = options.map((option) => {
        L.polyline(option.coordinates, {
          color: "#ffffff", weight: 11, opacity: 0.94,
          lineCap: "round", lineJoin: "round", interactive: false,
        }).addTo(nextLayer);
        return L.polyline(option.coordinates, {
          color: "#7da9d8", weight: 4, opacity: 0.66,
          lineCap: "round", lineJoin: "round", interactive: false,
        }).addTo(nextLayer);
      });
      g.clearLayers();
      nextLayer.addTo(g);
      routeLinesRef.current = nextLines;
      routeOptionsRef.current = options;
      onRouteOptions?.(options);
      const selectedIndex = Math.min(routeSelectedIndexRef.current, options.length - 1);
      const selectedLine = nextLines[selectedIndex];
      const selectedOption = options[selectedIndex];
      if (selectedLine && selectedOption) {
        selectedLine.setStyle({ color: "#1769d2", weight: 7, opacity: 1 });
        selectedLine.bringToFront();
        // Frame the route only once when route guidance starts. GPS refreshes and
        // alternative-route changes must never pull the user's map viewport back.
        if (!routeHasBeenFramedRef.current) {
          routeHasBeenFramedRef.current = true;
          m.fitBounds(selectedLine.getBounds(), { padding: [70, 70], maxZoom: 17 });
        }
        routeInfoRef.current?.({ distanceM: selectedOption.distanceM, durationS: selectedOption.durationS });
      }
    };

    const cachedOptions = routeCacheRef.current.get(routeKey);
    if (cachedOptions) {
      drawRoutes(cachedOptions);
      return () => { cancelled = true; };
    }

    const [fLat, fLng] = stableRoute.from;
    const [tLat, tLng] = stableRoute.to;
    const routerBases = stableRoute.mode === "foot"
      ? ["https://routing.openstreetmap.de/routed-foot/route/v1/driving/"]
      : [
          "https://router.project-osrm.org/route/v1/driving/",
          "https://routing.openstreetmap.de/routed-car/route/v1/driving/",
        ];
    const requestUrls = routerBases.map((base) =>
      `${base}${fLng},${fLat};${tLng},${tLat}?overview=full&geometries=geojson&alternatives=3&steps=false`,
    );

    const fetchRoute = async () => {
      let lastError: unknown = new Error("no-route");
      for (const url of requestUrls) {
        try {
          const response = await fetch(url, { signal: controller.signal });
          if (!response.ok) throw new Error(String(response.status));
          const data = await response.json() as {
            code: string;
            routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
          };
          if (data.code !== "Ok" || !data.routes?.length) throw new Error("no-route");
          return data;
        } catch (error) {
          if (error instanceof DOMException && error.name === "AbortError") throw error;
          lastError = error;
        }
      }
      throw lastError;
    };

    void fetchRoute()
      .then((d) => {
        if (cancelled) return;
        const seenRoutes = new Set<string>();
        const options: RouteOption[] = (d.routes ?? [])
          .map((item) => ({
            distanceM: item.distance,
            durationS: item.duration,
            coordinates: item.geometry.coordinates.map(([lng, lat]) => [lat, lng] as [number, number]),
          }))
          .filter((option) => {
            const stride = Math.max(1, Math.floor(option.coordinates.length / 8));
            const signature = option.coordinates
              .filter((_, index) => index % stride === 0)
              .map(([lat, lng]) => `${lat.toFixed(5)},${lng.toFixed(5)}`)
              .join("|");
            if (seenRoutes.has(signature)) return false;
            seenRoutes.add(signature);
            return true;
          })
          .slice(0, 3);
        if (!options.length) throw new Error("no-route");
        routeCacheRef.current.set(routeKey, options);
        drawRoutes(options);
      })
      .catch((error: unknown) => {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) return;
        const fallback = L.layerGroup();
        L.polyline([stableRoute.from, stableRoute.to], {
          color: "#ffffff", weight: 10, opacity: 0.9, lineCap: "round", lineJoin: "round", interactive: false,
        }).addTo(fallback);
        L.polyline([stableRoute.from, stableRoute.to], {
          color: "#1769d2", weight: 6, opacity: 0.95, dashArray: "8 9",
          lineCap: "round", lineJoin: "round", interactive: false,
        }).addTo(fallback);
        if (cancelled) return;
        g.clearLayers();
        fallback.addTo(g);
        routeLinesRef.current = [];
        routeOptionsRef.current = [];
        onRouteOptions?.([]);
        if (!routeHasBeenFramedRef.current) {
          routeHasBeenFramedRef.current = true;
          m.fitBounds(L.latLngBounds([stableRoute.from, stableRoute.to]), { padding: [70, 70] });
        }
        routeInfoRef.current?.(null, "Não foi possível calcular percursos pelas ruas. A linha directa é apenas uma referência.");
      });
    return () => { cancelled = true; controller.abort(); };
    // GPS updates below 10 m keep this key stable; cached keys never call a router again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  useEffect(() => {
    const m = map.current;
    if (!m || !route || !routeLinesRef.current.length) return;
    const selectedIndex = Math.min(routeSelectedIndex, routeLinesRef.current.length - 1);
    routeLinesRef.current.forEach((line, index) => {
      const active = index === selectedIndex;
      line.setStyle({
        color: active ? "#1769d2" : "#7da9d8",
        weight: active ? 7 : 4,
        opacity: active ? 1 : 0.66,
      });
      if (active) line.bringToFront();
    });
    const selectedLine = routeLinesRef.current[selectedIndex];
    const selectedOption = routeOptionsRef.current[selectedIndex];
    if (selectedLine && selectedOption) {
      // Switching alternatives changes only the highlighted line, not the map viewport.
      routeInfoRef.current?.({ distanceM: selectedOption.distanceM, durationS: selectedOption.durationS });
    }
  }, [routeSelectedIndex, routeKey]);

  return (
    <div className={cn("isolate", className?.match(/\b(absolute|fixed)\b/) ? null : "relative", className)}>
      <div ref={el} className="absolute inset-0" />
      {interactive && (
        <div className="absolute right-3 top-16 z-[500] flex flex-col items-end gap-2 sm:top-3">
          <div className="flex w-fit items-center gap-2">
            {onTogglePin && (
              <Button
                type="button"
                variant="glass"
                size="icon"
                className={cn("h-11 w-11 shrink-0 transition-colors", customPin ? "border-red-500 bg-red-600 text-white shadow-lg shadow-red-600/30 hover:bg-red-700 hover:text-white" : pinMode ? "border-blue-500 bg-blue-600 text-white shadow-lg shadow-blue-600/30 hover:bg-blue-700 hover:text-white" : "")}
                aria-label={customPin ? "Remover pin marcado" : pinMode ? "Cancelar colocação do pin" : "Marcar pin no mapa"}
                title={customPin ? "Remover pin" : pinMode ? "Cancelar colocação" : "Marcar pin"}
                aria-pressed={Boolean(pinMode || customPin)}
                onClick={onTogglePin}
              >
                <MapPin />
              </Button>
            )}
            <Button variant="glass" size="icon" className="h-11 w-11 shrink-0" aria-label="Orientar mapa para norte" title="Orientar para norte" onClick={() => {
              const current = map.current;
              if (current) current.setBearing(0);
            }}><RotateCw /></Button>
          </div>
          <div className="flex w-11 flex-col items-center overflow-hidden rounded-xl border border-border/70 bg-background/90 shadow-lg backdrop-blur">
            <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 rounded-none border-b border-border/60" aria-label="Aumentar zoom" title="Aumentar zoom" onClick={() => map.current?.zoomIn(1, { animate: true })}><Plus /></Button>
            <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 rounded-none" aria-label="Diminuir zoom" title="Diminuir zoom" onClick={() => map.current?.zoomOut(1, { animate: true })}><Minus /></Button>
          </div>
          <Button variant="glass" size="icon" className="h-11 w-11 shrink-0" aria-label="Ir para a minha localização" title="A minha localização" onClick={() => {
            // iOS requires compass permission to be requested directly from a user gesture.
            const orientationApi = DeviceOrientationEvent as typeof DeviceOrientationEvent & {
              requestPermission?: () => Promise<"granted" | "denied">;
            };
            if (typeof orientationApi.requestPermission === "function") {
              void orientationApi.requestPermission().then((permission) => {
                if (permission !== "granted") {
                  orientationMessageRef.current?.("Permita o acesso aos sensores de movimento para ativar a bússola.");
                }
              }).catch(() => {
                orientationMessageRef.current?.("Não foi possível ativar a bússola. Verifique as permissões dos sensores deste site.");
              });
            }
            recenterOnNextFixRef.current = true;
            onLocateUser?.();
            if (userLocation) {
              recenterOnNextFixRef.current = false;
              map.current?.flyTo(userLocation, Math.max(map.current.getZoom(), 16), { duration: 0.8 });
            }
          }}>
            <Compass />
          </Button>
          {onStartRoute && (customPin || selectedId) && (
            <Button
              type="button"
              variant="hero"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label="Traçar rota até ao destino marcado ou estabelecimento selecionado"
              title="Traçar rota"
              onClick={onStartRoute}
            >
              <RouteIcon />
            </Button>
          )}
          {route && onRouteModeChange && (
            <Button
              type="button"
              variant="glass"
              size="icon"
              className="h-11 w-11 shrink-0"
              aria-label={`Alternar para ${route.mode === "foot" ? "automóvel" : "pedestre"}`}
              title={`Alternar para ${route.mode === "foot" ? "Automóvel" : "Pedestre"}`}
              onClick={() => onRouteModeChange(route.mode === "foot" ? "driving" : "foot")}
            >
              {route.mode === "foot" ? <Footprints /> : <CarFront />}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
