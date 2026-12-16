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
    google?: any;
    __locappGoogleMapsLoader?: Promise<void>;
  }
}

const API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() ?? "";
const DEFAULT_CENTER = { lat: -8.8383, lng: 13.2344 };

function loadGoogleMaps(): Promise<void> {
  if (window.google?.maps?.Map) return Promise.resolve();
  if (window.__locappGoogleMapsLoader) return window.__locappGoogleMapsLoader;
  window.__locappGoogleMapsLoader = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(API_KEY)}&v=weekly&language=pt-PT&region=AO`;
    script.async = true;
    script.defer = true;
    script.onload = () => window.google?.maps?.Map ? resolve() : reject(new Error("A API do Google Maps não ficou disponível."));
    script.onerror = () => reject(new Error("Não foi possível carregar o Google Maps. Verifique a chave e as APIs activadas."));
    document.head.appendChild(script);
  }).catch((error) => {
    window.__locappGoogleMapsLoader = undefined;
    throw error;
  });
  return window.__locappGoogleMapsLoader;
}

export function GoogleMapsPreview() {
  const { data: vendors } = useSuspenseQuery(vendorsQuery());
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const infoRef = useRef<any>(null);
  const directionsRef = useRef<any[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PublicVendor | null>(null);
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [userPosition, setUserPosition] = useState<{lat:number;lng:number} | null>(null);
  const [routeMessage, setRouteMessage] = useState<string | null>(null);
  const [routeMode, setRouteMode] = useState<"DRIVING" | "WALKING">("DRIVING");

  const visibleVendors = useMemo(() => {
    const q = query.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return vendors.filter(hasCoords).filter((v) => !q || [v.business_name, v.category, v.address, v.municipality, v.province].some((s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q)));
  }, [vendors, query]);

  useEffect(() => {
    if (!API_KEY) {
      setError("A chave da Google Maps Platform ainda não está configurada neste ambiente de pré-visualização.");
      return;
    }
    let cancelled = false;
    loadGoogleMaps().then(() => {
      if (cancelled || !mapElement.current) return;
      const google = window.google;
      const map = new google.maps.Map(mapElement.current, {
        center: DEFAULT_CENTER,
        zoom: 12,
        mapTypeControl: true,
        mapTypeControlOptions: { position: google.maps.ControlPosition.TOP_LEFT },
        streetViewControl: true,
        fullscreenControl: true,
        zoomControl: true,
        clickableIcons: true,
        gestureHandling: "greedy",
        streetViewControlOptions: { position: google.maps.ControlPosition.RIGHT_BOTTOM },
      });
      mapRef.current = map;
      infoRef.current = new google.maps.InfoWindow();
      setReady(true);
    }).catch((err) => { if (!cancelled) setError(err instanceof Error ? err.message : "Erro ao iniciar o Google Maps."); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
    directionsRef.current.forEach((renderer) => renderer.setMap(null));
    directionsRef.current = [];
    const bounds = new window.google.maps.LatLngBounds();
    for (const vendor of visibleVendors) {
      const position = { lat: vendor.latitude as number, lng: vendor.longitude as number };
      const marker = new window.google.maps.Marker({
        map,
        position,
        title: vendor.business_name,
        label: { text: businessProfile(vendor.category).key === "atm" ? "M" : vendor.business_name.slice(0, 1).toUpperCase(), color: "#ffffff", fontWeight: "700" },
      });
      marker.addListener("click", () => {
        setSelected(vendor);
        infoRef.current?.setContent(`<div style="min-width:170px"><strong>${String(vendor.business_name).replace(/[&<>"']/g, "")}</strong><div>${String(vendor.municipality ?? "").replace(/[&<>"']/g, "")}</div></div>`);
        infoRef.current?.open({ anchor: marker, map });
      });
      markersRef.current.push(marker);
      bounds.extend(position);
    }
    if (visibleVendors.length > 1) map.fitBounds(bounds, 48);
    else if (visibleVendors.length === 1) map.setCenter({ lat: visibleVendors[0]!.latitude as number, lng: visibleVendors[0]!.longitude as number });
    else map.setCenter(DEFAULT_CENTER);
  }, [ready, visibleVendors]);

  function locateMe() {
    if (!navigator.geolocation) { setRouteMessage("Este dispositivo não disponibiliza geolocalização."); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        setUserPosition(point);
        setLocating(false);
        setRouteMessage("Localização obtida.");
        mapRef.current?.panTo(point);
        mapRef.current?.setZoom(15);
      },
      () => { setLocating(false); setRouteMessage("Não foi possível obter a localização. Verifique a permissão do navegador."); },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  }

  function showRoute() {
    if (!selected || !hasCoords(selected)) return;
    if (!userPosition) { setRouteMessage("Primeiro, seleccione «A minha localização»."); return; }
    directionsRef.current.forEach((renderer) => renderer.setMap(null));
    directionsRef.current = [];
    setRouteMessage("A calcular percurso…");
    const service = new window.google.maps.DirectionsService();
    service.route({
      origin: userPosition,
      destination: { lat: selected.latitude as number, lng: selected.longitude as number },
      travelMode: window.google.maps.TravelMode[routeMode],
      provideRouteAlternatives: true,
    }).then((result: any) => {
      const routes = result.routes.slice(0, 3);
      routes.forEach((route: any, index: number) => {
        const renderer = new window.google.maps.DirectionsRenderer({
          map: mapRef.current,
          directions: result,
          routeIndex: index,
          preserveViewport: index !== 0,
          polylineOptions: { strokeColor: ["#1769d2", "#e58a2b", "#269b72"][index], strokeWeight: index === 0 ? 7 : 5, strokeOpacity: index === 0 ? 0.95 : 0.55 },
          suppressMarkers: false,
        });
        directionsRef.current.push(renderer);
      });
      const leg = routes[0]?.legs?.[0];
      setRouteMessage(leg ? `${leg.distance?.text ?? ""} · ${leg.duration?.text ?? ""} · ${routes.length} opção(ões)` : "Percurso encontrado.");
    }).catch(() => setRouteMessage("Não foi possível calcular uma rota para este estabelecimento."));
  }

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b border-border bg-background px-4 py-3 sm:px-6">
        <Button variant="glass" size="sm" asChild><Link to="/"><ArrowLeft /> Voltar</Link></Button>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Google Maps · Protótipo</p>
          <p className="text-xs text-muted-foreground">Ambiente de comparação — o mapa actual não foi substituído.</p>
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Dados reais da Locapp</span>
      </div>
      <div className="relative flex-1 min-h-[68dvh] bg-muted">
        <div ref={mapElement} className="absolute inset-0" />
        {!ready && !error && <div className="absolute inset-0 grid place-items-center"><div className="flex items-center gap-2 rounded-xl bg-background px-4 py-3 shadow"><Loader2 className="h-4 w-4 animate-spin"/> A carregar Google Maps…</div></div>}
        {error && <div className="absolute inset-0 grid place-items-center p-5"><div className="max-w-lg rounded-2xl border border-border bg-background p-5 shadow-lg"><h2 className="font-semibold">Google Maps ainda não está ligado</h2><p className="mt-2 text-sm text-muted-foreground">{error}</p><p className="mt-3 text-sm">Configure <code>VITE_GOOGLE_MAPS_API_KEY</code> nas variáveis de ambiente de Preview da Vercel. Active Maps JavaScript API e restrinja a chave aos domínios da Locapp.</p></div></div>}
        {ready && <div className="absolute left-3 right-3 top-3 z-10 flex max-w-xl gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-border bg-background px-3 shadow"><Search className="h-4 w-4 text-muted-foreground"/><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar estabelecimento ou município" className="border-0 shadow-none focus-visible:ring-0"/></div>
          <Button variant="glass" size="icon" title="A minha localização" onClick={locateMe} disabled={locating}>{locating ? <Loader2 className="animate-spin"/> : <Crosshair/>}</Button>
        </div>}
        {ready && selected && <aside className="absolute bottom-3 left-3 right-3 z-10 mx-auto max-w-md rounded-2xl border border-border bg-background p-4 shadow-xl">
          <div className="flex items-start gap-3"><div className="min-w-0 flex-1"><h2 className="font-semibold">{selected.business_name}</h2><p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0"/>{[selected.address, selected.municipality, selected.province].filter(Boolean).join(" · ") || "Morada não indicada"}</p></div><Button variant="ghost" size="icon" onClick={() => {setSelected(null); setRouteMessage(null); directionsRef.current.forEach((r) => r.setMap(null)); directionsRef.current=[];}} aria-label="Fechar detalhes"><X/></Button></div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="hero" onClick={showRoute}><Navigation/> Traçar rota</Button>
            <Button size="sm" variant="glass" onClick={() => setRouteMode((m) => m === "DRIVING" ? "WALKING" : "DRIVING")}>{routeMode === "DRIVING" ? "Automóvel" : "A pé"}</Button>
            {selected.phone && <Button size="sm" variant="glass" asChild><a href={`tel:${selected.phone}`}><Phone/> Ligar</a></Button>}
          </div>
          {routeMessage && <p className="mt-2 text-xs text-muted-foreground" aria-live="polite">{routeMessage}</p>}
        </aside>}
        {ready && <div className="absolute bottom-3 right-3 z-[5] rounded-full border border-border bg-background/90 px-3 py-1 text-xs text-muted-foreground shadow">{visibleVendors.length} estabelecimentos</div>}
      </div>
      <div className="border-t border-border bg-background px-4 py-2 text-xs text-muted-foreground">Protótipo isolado. A navegação, os dados e o mapa actual da produção permanecem inalterados.</div>
    </main>
  );
}
