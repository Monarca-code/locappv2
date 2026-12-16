import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Crosshair, Loader2, MapPin, Navigation, Phone, Search, X } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { vendorsQuery } from "@/lib/queries";
import { hasCoords, type PublicVendor } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

declare global {
  interface Window {
    maplibregl?: any;
    __locappMapLibreLoader?: Promise<void>;
  }
}

const DEFAULT_CENTER: [number, number] = [13.2344, -8.8383];
const MAPLIBRE_VERSION = "5.6.2";
const OSM_STYLE = {
  version: 8,
  sources: {
    openstreetmap: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    },
  },
  layers: [{ id: "openstreetmap", type: "raster", source: "openstreetmap", minzoom: 0, maxzoom: 19 }],
};

function loadMapLibre(): Promise<void> {
  if (window.maplibregl?.Map) return Promise.resolve();
  if (window.__locappMapLibreLoader) return window.__locappMapLibreLoader;
  window.__locappMapLibreLoader = new Promise((resolve, reject) => {
    const cssId = "locapp-maplibre-css";
    if (!document.getElementById(cssId)) {
      const link = document.createElement("link");
      link.id = cssId;
      link.rel = "stylesheet";
      link.href = `https://unpkg.com/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.css`;
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = `https://unpkg.com/maplibre-gl@${MAPLIBRE_VERSION}/dist/maplibre-gl.js`;
    script.async = true;
    script.onload = () => window.maplibregl?.Map ? resolve() : reject(new Error("MapLibre GL não ficou disponível."));
    script.onerror = () => reject(new Error("Não foi possível carregar a biblioteca MapLibre GL."));
    document.head.appendChild(script);
  }).catch((error) => {
    window.__locappMapLibreLoader = undefined;
    throw error;
  });
  return window.__locappMapLibreLoader;
}

function safeText(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function GoogleMapsPreview() {
  const { data: vendors } = useSuspenseQuery(vendorsQuery());
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const userMarkerRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PublicVendor | null>(null);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [userPosition, setUserPosition] = useState<[number, number] | null>(null);
  const [routeMessage, setRouteMessage] = useState<string | null>(null);
  const [routeCount, setRouteCount] = useState(0);

  const visibleVendors = useMemo(() => {
    const q = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return vendors.filter(hasCoords).filter((v) => !q || [v.business_name, v.category, v.address, v.municipality, v.province].some((s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q)));
  }, [vendors, query]);

  useEffect(() => {
    let cancelled = false;
    loadMapLibre().then(() => {
      if (cancelled || !mapElement.current) return;
      const map = new window.maplibregl.Map({
        container: mapElement.current,
        style: OSM_STYLE,
        center: DEFAULT_CENTER,
        zoom: 12,
        attributionControl: true,
        maxZoom: 19,
      });
      map.addControl(new window.maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
      map.addControl(new window.maplibregl.FullscreenControl(), "top-right");
      map.on("load", () => { if (!cancelled) setReady(true); });
      map.on("error", (event: any) => {
        if (event?.error && !ready) setError("O mapa não conseguiu carregar os mosaicos do OpenStreetMap. Verifique a ligação à Internet.");
      });
      mapRef.current = map;
    }).catch((err) => {
      if (!cancelled) setError(err instanceof Error ? err.message : "Erro ao iniciar o mapa.");
    });
    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      userMarkerRef.current?.remove();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    removeRouteLayers(map);

    const bounds = new window.maplibregl.LngLatBounds();
    visibleVendors.forEach((vendor) => {
      const isAtm = businessProfile(vendor.category).key === "atm";
      const element = document.createElement("button");
      element.type = "button";
      element.className = "locapp-map-marker";
      element.textContent = isAtm ? "M" : vendor.business_name.slice(0, 1).toUpperCase();
      element.setAttribute("aria-label", vendor.business_name);
      Object.assign(element.style, {
        width: "34px", height: "34px", borderRadius: "50% 50% 50% 0",
        transform: "rotate(-45deg)", border: "2px solid white",
        background: isAtm ? "#e58a2b" : "#1769d2", color: "white",
        fontWeight: "700", fontSize: "13px", boxShadow: "0 2px 8px #0005",
        cursor: "pointer",
      });
      const label = element.textContent ?? "";
      element.textContent = "";
      const inner = document.createElement("span");
      inner.textContent = label;
      Object.assign(inner.style, { display: "block", transform: "rotate(45deg)" });
      element.appendChild(inner);
      const popup = new window.maplibregl.Popup({ offset: 22, closeButton: true }).setHTML(
        `<div style="min-width:160px"><strong>${safeText(vendor.business_name)}</strong><div>${safeText(vendor.municipality)}</div></div>`,
      );
      const marker = new window.maplibregl.Marker({ element, anchor: "bottom" })
        .setLngLat([vendor.longitude as number, vendor.latitude as number])
        .setPopup(popup)
        .addTo(map);
      element.addEventListener("click", () => {
        setSelected(vendor);
        setRouteMessage(null);
        setRouteCount(0);
      });
      markersRef.current.push(marker);
      bounds.extend([vendor.longitude as number, vendor.latitude as number]);
    });
    if (visibleVendors.length > 1) map.fitBounds(bounds, { padding: 70, maxZoom: 15 });
    else if (visibleVendors.length === 1) map.flyTo({ center: [visibleVendors[0]!.longitude as number, visibleVendors[0]!.latitude as number], zoom: 15 });
    else map.flyTo({ center: DEFAULT_CENTER, zoom: 12 });
  }, [ready, visibleVendors]);

  function removeRouteLayers(map: any) {
    ["locapp-route-0", "locapp-route-1", "locapp-route-2"].forEach((id) => {
      if (map.getLayer(id)) map.removeLayer(id);
      const sourceId = id.replace("route-", "route-source-");
      if (map.getSource(sourceId)) map.removeSource(sourceId);
    });
  }

  function locateMe() {
    if (!navigator.geolocation) {
      setRouteMessage("Este dispositivo não disponibiliza geolocalização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point: [number, number] = [position.coords.longitude, position.coords.latitude];
        setUserPosition(point);
        setLocating(false);
        setRouteMessage("Localização obtida.");
        const map = mapRef.current;
        if (map) {
          userMarkerRef.current?.remove();
          const el = document.createElement("div");
          Object.assign(el.style, { width: "16px", height: "16px", borderRadius: "50%", background: "#1769d2", border: "3px solid white", boxShadow: "0 0 0 7px #1769d244" });
          userMarkerRef.current = new window.maplibregl.Marker({ element: el }).setLngLat(point).addTo(map);
          map.flyTo({ center: point, zoom: 15 });
        }
      },
      () => {
        setLocating(false);
        setRouteMessage("Não foi possível obter a localização. Verifique a permissão do navegador.");
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  async function showRoute() {
    if (!selected || !hasCoords(selected)) return;
    if (!userPosition) {
      setRouteMessage("Primeiro, seleccione «A minha localização».");
      return;
    }
    const map = mapRef.current;
    if (!map) return;
    removeRouteLayers(map);
    setRouteMessage("A calcular percurso…");
    setRouteCount(0);
    const destination: [number, number] = [selected.longitude, selected.latitude];
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${userPosition[0]},${userPosition[1]};${destination[0]},${destination[1]}?alternatives=true&overview=full&geometries=geojson&steps=false`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("O serviço de rotas não respondeu.");
      const result = await response.json();
      if (result.code !== "Ok" || !result.routes?.length) throw new Error("Não foi encontrada uma rota rodoviária.");
      const routes = result.routes.slice(0, 3);
      routes.forEach((route: any, index: number) => {
        const sourceId = `locapp-route-source-${index}`;
        const layerId = `locapp-route-${index}`;
        map.addSource(sourceId, {
          type: "geojson",
          data: { type: "Feature", properties: {}, geometry: route.geometry },
        });
        map.addLayer({
          id: layerId,
          type: "line",
          source: sourceId,
          layout: { "line-join": "round", "line-cap": "round" },
          paint: {
            "line-color": ["#1769d2", "#e58a2b", "#269b72"][index],
            "line-width": index === 0 ? 6 : 4,
            "line-opacity": index === 0 ? 0.95 : 0.55,
          },
        });
      });
      const best = routes[0];
      const minutes = Math.round(best.duration / 60);
      const km = (best.distance / 1000).toFixed(1).replace(".", ",");
      setRouteCount(routes.length);
      setRouteMessage(`${km} km · cerca de ${minutes} min · ${routes.length} opção(ões) de percurso`);
      const coordinates = best.geometry.coordinates;
      const bounds = coordinates.reduce((box: any, point: [number, number]) => box.extend(point), new window.maplibregl.LngLatBounds(coordinates[0], coordinates[0]));
      map.fitBounds(bounds, { padding: 80 });
    } catch (err) {
      setRouteMessage(err instanceof Error ? err.message : "Não foi possível calcular a rota.");
    }
  }

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
        <Button variant="glass" size="sm" asChild><Link to="/"><ArrowLeft /> Voltar</Link></Button>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">OpenStreetMap · Protótipo</p>
          <p className="text-xs text-muted-foreground">MapLibre GL + dados OpenStreetMap — o mapa actual não foi substituído.</p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Dados reais da Locapp</span>
      </div>
      <div className="relative flex-1 min-h-[68dvh] bg-muted">
        <div ref={mapElement} className="absolute inset-0" />
        {!ready && !error && <div className="absolute inset-0 grid place-items-center"><div className="flex items-center gap-2 rounded-xl bg-background px-4 py-3 shadow"><Loader2 className="h-4 w-4 animate-spin"/> A carregar OpenStreetMap…</div></div>}
        {error && <div className="absolute inset-0 grid place-items-center p-5"><div className="max-w-lg rounded-2xl border border-border bg-background p-5 shadow-lg"><h2 className="font-semibold">Mapa ainda não disponível</h2><p className="mt-2 text-sm text-muted-foreground">{error}</p></div></div>}
        {ready && <div className="absolute left-3 right-3 top-3 z-10 flex max-w-xl gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 shadow"><Search className="h-4 w-4 text-muted-foreground"/><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar estabelecimento ou município" className="border-0 shadow-none focus-visible:ring-0"/></div>
          <Button variant="glass" size="icon" title="A minha localização" onClick={locateMe} disabled={locating}>{locating ? <Loader2 className="animate-spin"/> : <Crosshair/>}</Button>
        </div>}
        {ready && selected && <aside className="absolute bottom-3 left-3 right-3 z-10 mx-auto max-w-md rounded-2xl border border-border bg-background p-4 shadow-xl">
          <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="font-semibold">{selected.business_name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0"/>{[selected.address, selected.municipality, selected.province].filter(Boolean).join(" · ") || "Morada não indicada"}</p></div><Button variant="ghost" size="icon" onClick={() => {setSelected(null); setRouteMessage(null); setRouteCount(0); removeRouteLayers(mapRef.current);}} aria-label="Fechar detalhes"><X/></Button></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="hero" onClick={showRoute}><Navigation/> Traçar rota</Button>
            {selected.phone && <Button size="sm" variant="glass" asChild><a href={`tel:${selected.phone}`}><Phone/> Ligar</a></Button>}
          </div>
          {routeMessage && <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{routeMessage}</p>}
          {routeCount > 1 && <p className="mt-1 text-xs text-muted-foreground">Os percursos alternativos aparecem no mapa em cores diferentes.</p>}
        </aside>}
        {ready && <div className="absolute bottom-3 right-3 z-[5] rounded-full border border-border bg-background/90 px-3 py-1 text-xs text-muted-foreground shadow">{visibleVendors.length} estabelecimentos</div>}
      </div>
      <div className="border-t border-border bg-background px-4 py-2 text-xs text-muted-foreground">Mapas © OpenStreetMap contributors · Rotas por OSRM. Protótipo isolado; a produção permanece inalterada.</div>
    </main>
  );
}
