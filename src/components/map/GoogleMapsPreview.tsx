import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ArrowLeft, Crosshair, Loader2, MapPin, Navigation, Phone, Search, X } from "lucide-react";
import { hasCoords, type PublicVendor } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEFAULT_CENTER: L.LatLngExpression = [-8.8383, 13.2344];
const ROUTE_COLORS = ["#1769d2", "#e58a2b", "#269b72"];

function safeText(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export function GoogleMapsPreview({ vendors }: { vendors: PublicVendor[] }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const routeLayersRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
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
    if (!mapElement.current || mapRef.current) return;
    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;
    try {
      const map = L.map(mapElement.current, {
        center: DEFAULT_CENTER,
        zoom: 12,
        zoomControl: true,
        attributionControl: true,
        preferCanvas: true,
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        maxNativeZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      markersRef.current = L.layerGroup().addTo(map);
      routeLayersRef.current = L.layerGroup().addTo(map);
      map.on("tileerror", () => {
        if (!cancelled) setError("Não foi possível carregar os mapas OpenStreetMap. Verifique a ligação à Internet ou tente novamente.");
      });
      map.on("load", () => { if (!cancelled) setReady(true); });
      map.whenReady(() => { if (!cancelled) setReady(true); });
      mapRef.current = map;
      resizeObserver = new ResizeObserver(() => map.invalidateSize({ pan: false }));
      resizeObserver.observe(mapElement.current);
      requestAnimationFrame(() => map.invalidateSize({ pan: false }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível iniciar o mapa.");
    }
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      markersRef.current = null;
      routeLayersRef.current = null;
      userMarkerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = markersRef.current;
    if (!ready || !map || !layer) return;
    layer.clearLayers();
    routeLayersRef.current?.clearLayers();
    const points: L.LatLngExpression[] = [];
    visibleVendors.forEach((vendor) => {
      const isAtm = businessProfile(vendor.category).key === "atm";
      const marker = L.marker([vendor.latitude as number, vendor.longitude as number], {
        icon: L.divIcon({
          className: "locapp-map-marker-wrap",
          html: `<span style="display:grid;place-items:center;width:34px;height:34px;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${isAtm ? "#e58a2b" : "#1769d2"};color:#fff;font-size:13px;font-weight:700;box-shadow:0 2px 8px #0005"><span style="transform:rotate(45deg)">${isAtm ? "M" : safeText(vendor.business_name.slice(0, 1).toUpperCase())}</span></span>`,
          iconSize: [34, 34],
          iconAnchor: [17, 34],
        }),
        title: vendor.business_name,
        alt: vendor.business_name,
      });
      marker.bindPopup(`<strong>${safeText(vendor.business_name)}</strong><br/>${safeText(vendor.municipality)}`);
      marker.on("click", () => {
        setSelected(vendor);
        setRouteMessage(null);
        setRouteCount(0);
      });
      marker.addTo(layer);
      points.push([vendor.latitude as number, vendor.longitude as number]);
    });
    if (points.length > 1) map.fitBounds(L.latLngBounds(points), { padding: [70, 70], maxZoom: 15 });
    else if (points.length === 1) map.setView(points[0]!, 15);
    else map.setView(DEFAULT_CENTER, 12);
    requestAnimationFrame(() => map.invalidateSize({ pan: false }));
  }, [ready, visibleVendors]);

  function locateMe() {
    if (!navigator.geolocation) {
      setRouteMessage("Este dispositivo não disponibiliza geolocalização.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point: [number, number] = [position.coords.latitude, position.coords.longitude];
        setUserPosition(point);
        setLocating(false);
        setRouteMessage("Localização obtida.");
        const map = mapRef.current;
        if (map) {
          userMarkerRef.current?.remove();
          userMarkerRef.current = L.marker(point, {
            icon: L.divIcon({
              className: "locapp-user-location",
              html: '<span style="display:block;width:16px;height:16px;border-radius:50%;background:#1769d2;border:3px solid white;box-shadow:0 0 0 7px #1769d244"></span>',
              iconSize: [16, 16],
              iconAnchor: [8, 8],
            }),
            title: "A minha localização",
          }).addTo(map);
          map.flyTo(point, 15);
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
    routeLayersRef.current?.clearLayers();
    setRouteMessage("A calcular percurso…");
    setRouteCount(0);
    const destination: [number, number] = [selected.latitude, selected.longitude];
    try {
      const url = `https://router.project-osrm.org/route/v1/driving/${userPosition[1]},${userPosition[0]};${destination[1]},${destination[0]}?alternatives=true&overview=full&geometries=geojson&steps=false`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("O serviço de rotas não respondeu.");
      const result = await response.json();
      if (result.code !== "Ok" || !result.routes?.length) throw new Error("Não foi encontrada uma rota rodoviária.");
      const routes = result.routes.slice(0, 3);
      routes.forEach((route: any, index: number) => {
        const latlngs = route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng] as L.LatLngExpression);
        L.polyline(latlngs, {
          color: ROUTE_COLORS[index],
          weight: index === 0 ? 6 : 4,
          opacity: index === 0 ? 0.95 : 0.55,
        }).addTo(routeLayersRef.current!);
      });
      const best = routes[0];
      const minutes = Math.round(best.duration / 60);
      const km = (best.distance / 1000).toFixed(1).replace(".", ",");
      setRouteCount(routes.length);
      setRouteMessage(`${km} km · cerca de ${minutes} min · ${routes.length} opção(ões) de percurso`);
      const coordinates = best.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng] as L.LatLngExpression);
      map.fitBounds(L.latLngBounds(coordinates), { padding: [80, 80] });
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
          <p className="text-xs text-muted-foreground">Leaflet + dados OpenStreetMap — o mapa actual não foi substituído.</p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Dados reais da Locapp</span>
      </div>
      <div className="relative flex-1 min-h-[68dvh] bg-muted">
        <div ref={mapElement} className="absolute inset-0 z-0" />
        {!ready && !error && <div className="absolute inset-0 z-[5] grid place-items-center"><div className="flex items-center gap-2 rounded-xl bg-background px-4 py-3 shadow"><Loader2 className="h-4 w-4 animate-spin"/> A carregar OpenStreetMap…</div></div>}
        {error && <div className="absolute inset-0 z-[6] grid place-items-center p-5"><div className="max-w-lg rounded-2xl border border-border bg-background p-5 shadow-lg"><h2 className="font-semibold">Mapa ainda não disponível</h2><p className="mt-2 text-sm text-muted-foreground">{error}</p></div></div>}
        {ready && <div className="absolute left-3 right-3 top-3 z-[500] flex max-w-xl gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 shadow"><Search className="h-4 w-4 text-muted-foreground"/><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar estabelecimento ou município" className="border-0 shadow-none focus-visible:ring-0"/></div>
          <Button variant="glass" size="icon" title="A minha localização" onClick={locateMe} disabled={locating}>{locating ? <Loader2 className="animate-spin"/> : <Crosshair/>}</Button>
        </div>}
        {ready && selected && <aside className="absolute bottom-3 left-3 right-3 z-[500] mx-auto max-w-md rounded-2xl border border-border bg-background p-4 shadow-xl">
          <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="font-semibold">{selected.business_name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0"/>{[selected.address, selected.municipality, selected.province].filter(Boolean).join(" · ") || "Morada não indicada"}</p></div><Button variant="ghost" size="icon" onClick={() => {setSelected(null); setRouteMessage(null); setRouteCount(0); routeLayersRef.current?.clearLayers();}} aria-label="Fechar detalhes"><X/></Button></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="hero" onClick={showRoute}><Navigation/> Traçar rota</Button>
            {selected.phone && <Button size="sm" variant="glass" asChild><a href={`tel:${selected.phone}`}><Phone/> Ligar</a></Button>}
          </div>
          {routeMessage && <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{routeMessage}</p>}
          {routeCount > 1 && <p className="mt-1 text-xs text-muted-foreground">Os percursos alternativos aparecem no mapa em cores diferentes.</p>}
        </aside>}
        {ready && <div className="absolute bottom-3 right-3 z-[500] rounded-full border border-border bg-background/90 px-3 py-1 text-xs text-muted-foreground shadow">{visibleVendors.length} estabelecimentos</div>}
      </div>
      <div className="border-t border-border bg-background px-4 py-2 text-xs text-muted-foreground">Mapas © OpenStreetMap contributors · Rotas por OSRM. Protótipo isolado; a produção permanece inalterada.</div>
    </main>
  );
}
