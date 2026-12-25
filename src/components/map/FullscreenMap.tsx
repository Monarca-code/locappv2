import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, Loader2, MapPin, Phone, Route as RouteIcon, Search, X } from "lucide-react";
import { MapView } from "./MapView";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGeolocation } from "@/hooks/use-geolocation";
import { atmCashStatusLabel, categoryInfo, distanceKm, formatDateTime, hasCoords, type PublicVendor } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { cn } from "@/lib/utils";
import { useSignedUrls } from "@/lib/media";
import type { RouteInfo, RouteOption } from "./map-types";

export function FullscreenMap({
  open,
  onClose,
  vendors,
  initialSelectedId,
  startRoute = false,
}: {
  open: boolean;
  onClose: () => void;
  vendors: PublicVendor[];
  initialSelectedId?: string | null;
  /** Open straight into the route to the selected establishment. */
  startRoute?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(initialSelectedId ?? null);
  const [mapQuery, setMapQuery] = useState("");
  const [panelVisible, setPanelVisible] = useState(true);
  const [panelLevel, setPanelLevel] = useState<0 | 1 | 2>(1);
  const [panelDragHeight, setPanelDragHeight] = useState<number | null>(null);
  const panelDragRef = useRef<{ pointerId: number; startY: number; startHeight: number } | null>(null);
  const panelDidDragRef = useRef(false);
  const geo = useGeolocation();
  const [routing, setRouting] = useState(false);
  const [routeMode, setRouteMode] = useState<"foot" | "driving">("driving");
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null);
  const [routeOptions, setRouteOptions] = useState<RouteOption[]>([]);
  const [routeSelectedIndex, setRouteSelectedIndex] = useState(0);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [orientationMessage, setOrientationMessage] = useState<string | null>(null);
  const [showMapNotice, setShowMapNotice] = useState(true);
  const [expandedImage, setExpandedImage] = useState<string | null>(null);
  const [pinMode, setPinMode] = useState(false);
  const [customPin, setCustomPin] = useState<[number, number] | null>(null);

  function startRouting() {
    setPanelVisible(true);
    // Starting a route must not expand or reposition the information sheet.
    setRouting(true);
    setRouteInfo(null);
    setRouteOptions([]);
    setRouteSelectedIndex(0);
    setRouteError(null);
    if (!geo.position) geo.locate();
  }

  useEffect(() => {
    if (!open) {
      setCustomPin(null);
      setPinMode(false);
      setRouting(false);
      setRouteInfo(null);
      setRouteOptions([]);
      return;
    }
    setSelected(initialSelectedId ?? null);
    setCustomPin(null);
    setPinMode(false);
    setPanelVisible(true);
    setPanelLevel(1);
    if (startRoute && initialSelectedId) startRouting();
    else setRouting(false);
    setShowMapNotice(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialSelectedId, startRoute]);

  useEffect(() => {
    if (!open || !("permissions" in navigator) || !("geolocation" in navigator)) return;
    let cancelled = false;
    navigator.permissions.query({ name: "geolocation" as PermissionName }).then((permission) => {
      if (!cancelled && permission.state === "granted") geo.locate();
    }).catch(() => undefined);
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const markers = useMemo(
    () =>
      vendors.filter(hasCoords).map((v) => ({
        id: v.id,
        lat: v.latitude as number,
        lng: v.longitude as number,
        title: v.business_name,
        subtitle: [v.municipality, v.province, v.country_name].filter(Boolean).join(" · "),
        category: businessProfile(v.category).key,
        atmCashStatus: v.atm_cash_status,
        atmCashCheckedAt: v.atm_cash_checked_at,
        timezone: v.timezone,
      })),
    [vendors],
  );
  const normalizeMapText = useCallback((value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt"), []);
  const normalizedMapQuery = normalizeMapText(mapQuery.trim());
  const mapSuggestions = useMemo(() => {
    if (normalizedMapQuery.length < 2) return [];
    return vendors.filter((item) => {
      const haystack = [item.business_name, item.address, item.municipality, item.province, item.country_name, item.category, item.business_type]
        .filter(Boolean).join(" ");
      return normalizeMapText(haystack).includes(normalizedMapQuery);
    }).slice(0, 6);
  }, [vendors, normalizedMapQuery, normalizeMapText]);
  const vendor = vendors.find((v) => v.id === selected) ?? null;
  const gallery = vendor?.gallery_urls ?? [];
  const gallerySigned = useSignedUrls(gallery);
  const vendorImagePaths = useMemo(() => vendor?.image_url ? [vendor.image_url] : [], [vendor?.image_url]);
  const vendorImageSigned = useSignedUrls(vendorImagePaths);
  const relatedVendors = useMemo(() => {
    if (!vendor) return [];
    return vendors
      .filter((item) => item.id !== vendor.id && businessProfile(item.category).key === businessProfile(vendor.category).key)
      .sort((a, b) => {
        if (!geo.position) return a.business_name.localeCompare(b.business_name, "pt");
        const aDistance = hasCoords(a) ? distanceKm(geo.position, [a.latitude, a.longitude]) : Number.POSITIVE_INFINITY;
        const bDistance = hasCoords(b) ? distanceKm(geo.position, [b.latitude, b.longitude]) : Number.POSITIVE_INFINITY;
        return aDistance - bDistance;
      })
      .slice(0, 6);
  }, [vendors, vendor, geo.position]);
  const relatedImagePaths = useMemo(
    () => relatedVendors.map((item) => item.image_url).filter((value): value is string => Boolean(value)),
    [relatedVendors],
  );
  const relatedImagesSigned = useSignedUrls(relatedImagePaths);
  const routeTarget = customPin ?? (vendor && hasCoords(vendor) ? [vendor.latitude, vendor.longitude] as [number, number] : null);
  const route =
    routing && geo.position && routeTarget
      ? { from: geo.position, to: routeTarget, mode: routeMode }
      : null;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Mapa em ecrã inteiro">
      <header className="glass absolute inset-x-3 top-3 z-[700] flex h-11 items-center justify-between gap-2 rounded-2xl border border-border/70 px-3 shadow-lg backdrop-blur-xl sm:relative sm:inset-auto sm:z-auto sm:h-12 sm:shrink-0 sm:rounded-none sm:border-x-0 sm:border-t-0 sm:shadow-none sm:px-5">
        <div className="flex items-center gap-3">
          <Logo compact />
          <span className="hidden text-sm text-muted-foreground sm:inline">· Explorar mapa</span>
        </div>
        <Button size="sm" variant="glass" className="h-8 px-2.5 text-xs" onClick={onClose} aria-label="Fechar mapa e voltar">
          <X className="h-3.5 w-3.5" /> Fechar
        </Button>
      </header>

      <div className="relative flex-1">
        {(geo.message || geo.orientationMessage || orientationMessage) && showMapNotice && (
          <div className="glass pointer-events-auto absolute left-2 right-2 top-2 z-[650] mx-auto flex max-w-md items-start gap-2 rounded-xl border border-border px-3 py-2 text-[11px] shadow-lg sm:left-auto sm:right-4 sm:top-4">
            <p className="min-w-0 flex-1 text-muted-foreground">{geo.message ?? geo.orientationMessage ?? orientationMessage}</p>
            <button type="button" onClick={() => setShowMapNotice(false)} className="shrink-0 rounded p-0.5 text-muted-foreground" aria-label="Fechar aviso"><X className="h-3.5 w-3.5"/></button>
          </div>
        )}
        <div className="absolute left-1/2 top-3 z-[620] hidden w-[min(94vw,520px)] -translate-x-1/2 flex-col sm:flex">
          <div className="order-2 flex h-11 items-center gap-2 rounded-2xl border border-border bg-background/95 px-3 shadow-lg backdrop-blur">
            <Search className="h-4 w-4 shrink-0 text-highlight" />
            <input
              value={mapQuery}
              onChange={(event) => setMapQuery(event.target.value)}
              placeholder="Pesquisar estabelecimento no mapa..."
              aria-label="Pesquisar estabelecimento no mapa"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {mapQuery && <button type="button" onClick={() => setMapQuery("")} aria-label="Limpar pesquisa" className="rounded-md p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>}
          </div>
          {mapSuggestions.length > 0 && (
            <div className="order-1 mb-1 overflow-hidden rounded-2xl border border-border bg-background/95 shadow-xl backdrop-blur">
              {mapSuggestions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelected(item.id);
                    setPanelVisible(true);
                    setRouting(false);
                    setMapQuery("");
                  }}
                  className="flex w-full items-start gap-2 border-b border-border/60 px-3 py-2.5 text-left last:border-0 hover:bg-surface-raised"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">{item.business_name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{[item.address, item.municipality, item.province, item.country_name].filter(Boolean).join(" · ") || "Morada não indicada"}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
          {normalizedMapQuery.length >= 2 && mapSuggestions.length === 0 && (
            <p className="order-1 mb-1 rounded-xl border border-border bg-background/95 px-3 py-2 text-xs text-muted-foreground shadow">Nenhum estabelecimento encontrado.</p>
          )}
        </div>
        <div className="absolute left-3 top-16 z-[610] flex flex-col gap-2 sm:left-4 sm:top-20">
          <Button
            type="button"
            size="sm"
            variant={pinMode ? "hero" : "glass"}
            className="h-9 gap-2 rounded-xl px-3 text-xs shadow-lg"
            aria-pressed={pinMode}
            onClick={() => { setPinMode((active) => !active); setRouting(false); }}
          >
            <MapPin className="h-4 w-4" /> {pinMode ? "Toque no mapa…" : "Marcar pin"}
          </Button>
          {customPin && (
            <>
              <Button
                type="button"
                size="sm"
                variant="hero"
                className="h-9 gap-2 rounded-xl px-3 text-xs shadow-lg"
                onClick={() => { setPinMode(false); startRouting(); }}
              >
                <RouteIcon className="h-4 w-4" /> Traçar rota
              </Button>
              <Button
                type="button"
                size="sm"
                variant="glass"
                className="h-9 gap-2 rounded-xl px-3 text-xs shadow-lg"
                onClick={() => { setCustomPin(null); setRouting(false); setRouteInfo(null); setRouteOptions([]); setRouteError(null); }}
              >
                <X className="h-4 w-4" /> Remover pin
              </Button>
            </>
          )}
          {pinMode && <p className="max-w-44 rounded-lg border border-border bg-background/95 px-2.5 py-2 text-[11px] text-muted-foreground shadow-lg">Toque num ponto do mapa para marcar o destino.</p>}
          {customPin && routing && (
            <p className="max-w-52 rounded-lg border border-border bg-background/95 px-2.5 py-2 text-[11px] text-muted-foreground shadow-lg" aria-live="polite">
              {geo.status === "loading" ? "A obter a sua localização…" : routeInfo ? <><strong>{(routeInfo.distanceM / 1000).toFixed(1)} km</strong> · cerca de <strong>{Math.max(1, Math.round(routeInfo.durationS / 60))} min</strong></> : routeError ?? "A calcular o percurso…"}
            </p>
          )}
        </div>
        <MapView
          className="absolute inset-0"
          markers={markers}
          selectedId={selected}
          onMarkerClick={(id) => {
            setSelected(id);
            setPanelVisible(true);
            setRouting(false);
          }}
          route={route}
          customPin={customPin}
          onMapClick={(lat, lng) => {
            if (!pinMode) return;
            setCustomPin([lat, lng]);
            setPinMode(false);
            setSelected(null);
            setRouting(false);
            setRouteInfo(null);
            setRouteOptions([]);
            setRouteError(null);
          }}
          onRouteModeChange={(mode) => { setRouteMode(mode); setRouteSelectedIndex(0); setRouteOptions([]); setRouteInfo(null); setRouteError(null); }}
          routeSelectedIndex={routeSelectedIndex}
          onRouteOptions={setRouteOptions}
          onRouteInfo={(info, err) => {
            setRouteInfo(info);
            setRouteError(err ?? null);
          }}
          userLocation={geo.position}
          onLocateUser={geo.locate}
          onStartRoute={vendor && hasCoords(vendor) ? startRouting : undefined}
          fitToMarkers={!initialSelectedId}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex items-end justify-center px-0 pb-[env(safe-area-inset-bottom)] pt-0 sm:bottom-0 sm:px-0 sm:pb-0">
          <div className={cn("pointer-events-auto absolute left-1 right-1 z-[520] flex flex-col sm:hidden", vendor && panelVisible ? "bottom-[calc(100%+0.5rem)]" : "bottom-3")}>
            <div className="order-2 flex h-[52px] items-center gap-2 rounded-2xl border border-border/80 bg-background/95 px-3 shadow-xl backdrop-blur-2xl">
              <Search className="h-4 w-4 shrink-0 text-highlight" />
              <input value={mapQuery} onChange={(event) => setMapQuery(event.target.value)} placeholder="Pesquisar no Locapp" aria-label="Pesquisar estabelecimento no mapa" autoComplete="off" className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
              {mapQuery && <button type="button" onClick={() => setMapQuery("")} aria-label="Limpar pesquisa" className="rounded-md p-1 text-muted-foreground"><X className="h-4 w-4" /></button>}
            </div>
            {mapSuggestions.length > 0 && <div className="order-1 mb-2 overflow-hidden rounded-2xl border border-border bg-background/95 shadow-xl backdrop-blur-2xl">{mapSuggestions.map((item) => <button key={item.id} type="button" onClick={() => { setSelected(item.id); setPanelVisible(true); setPanelLevel(1); setRouting(false); setMapQuery(""); }} className="flex w-full items-center gap-2 border-b border-border/60 px-3 py-3 text-left last:border-0"><MapPin className="h-4 w-4 shrink-0 text-highlight"/><span className="min-w-0 flex-1 truncate text-sm font-medium">{item.business_name}</span></button>)}</div>}
            {normalizedMapQuery.length >= 2 && mapSuggestions.length === 0 && <p className="order-1 mb-2 rounded-xl border border-border bg-background/95 px-3 py-2 text-xs text-muted-foreground shadow">Nenhum estabelecimento encontrado.</p>}
          </div>
          {vendor && panelVisible && (
            <aside onPointerDown={(e) => e.stopPropagation()} onWheel={(e) => e.stopPropagation()} style={{ touchAction: "pan-y", ...(panelDragHeight !== null ? { maxHeight: `${panelDragHeight}px`, transition: "none" } : {}) }} className={cn("bg-panel/95 shadow-[0_-12px_45px_rgba(0,0,0,0.18)] pointer-events-auto w-[calc(100%-12px)] max-w-none translate-y-0 rounded-t-[1.6rem] border border-border/80 px-4 pt-3 pb-4 backdrop-blur-2xl transition-[max-height,transform] duration-200 sm:w-full sm:max-w-none sm:rounded-t-2xl sm:rounded-b-none sm:pt-2 sm:pb-3 sm:shadow-card", panelDragHeight !== null ? "" : panelLevel === 2 ? "max-h-[min(86dvh,780px)] overflow-y-auto" : panelLevel === 1 ? "max-h-[190px] overflow-y-auto sm:max-h-[112px] sm:overflow-hidden" : "max-h-[68px] overflow-hidden")}>
              <button
                type="button"
                className="mx-auto mb-2 flex w-full touch-none select-none flex-col items-center gap-1 text-[11px] font-medium text-muted-foreground"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const aside = event.currentTarget.closest("aside");
                  if (!aside) return;
                  panelDragRef.current = { pointerId: event.pointerId, startY: event.clientY, startHeight: aside.getBoundingClientRect().height };
                  panelDidDragRef.current = false;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const drag = panelDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  const maxHeight = Math.min(window.innerHeight * 0.86, 780);
                  const nextHeight = Math.min(maxHeight, Math.max(68, drag.startHeight + drag.startY - event.clientY));
                  if (Math.abs(event.clientY - drag.startY) > 3) panelDidDragRef.current = true;
                  setPanelDragHeight(nextHeight);
                }}
                onPointerUp={(event) => {
                  const drag = panelDragRef.current;
                  if (!drag || drag.pointerId !== event.pointerId) return;
                  const maxHeight = Math.min(window.innerHeight * 0.86, 780);
                  const nextHeight = Math.min(maxHeight, Math.max(68, drag.startHeight + drag.startY - event.clientY));
                  if (panelDidDragRef.current) setPanelLevel(nextHeight < 150 ? 0 : nextHeight < Math.min(420, maxHeight * 0.58) ? 1 : 2);
                  panelDragRef.current = null;
                  setPanelDragHeight(null);
                }}
                onPointerCancel={() => { panelDragRef.current = null; setPanelDragHeight(null); }}
                onClick={() => {
                  if (panelDidDragRef.current) { panelDidDragRef.current = false; return; }
                  setPanelLevel((level) => level === 2 ? 1 : level === 1 ? 2 : 1);
                }}
                aria-expanded={panelLevel === 2}
              ><span className="h-1 w-10 rounded-full bg-muted-foreground/45"/>{panelLevel === 2 ? "Recolher informações" : panelLevel === 1 ? "Puxe para ver informações" : "Abrir informações"}</button>
              <div className="flex items-start gap-3 rounded-2xl border border-border/60 bg-background/55 p-3 shadow-sm">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-gradient-to-br from-primary/15 via-surface-raised to-highlight/10">
                  {vendor.image_url && vendorImageSigned.data?.[vendor.image_url]
                    ? <img src={vendorImageSigned.data[vendor.image_url]} alt={`Imagem de ${vendor.business_name}`} className="h-full w-full object-cover" />
                    : <div className="flex h-full w-full items-center justify-center text-highlight"><Building2 className="h-6 w-6" /></div>}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px]">{categoryInfo(vendor.category).singular}</Badge>
                    {vendor.is_demo && <Badge variant="demo">Demonstração</Badge>}
                  </div>
                  <h3 className="line-clamp-2 break-words font-display text-base font-semibold leading-tight tracking-tight">{vendor.business_name}</h3>
                  {panelLevel > 0 && vendor.business_type && <p className="mt-1 line-clamp-1 break-words text-xs text-highlight/90">{vendor.business_type}</p>}
                </div>
                <button type="button" onClick={() => setPanelVisible(false)} className="rounded-lg p-1 text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground" aria-label="Fechar detalhes">
                  <X className="h-4 w-4" />
                </button>
              </div>
              {panelLevel > 0 && businessProfile(vendor.category).key === "atm" && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-surface-raised/80 px-3 py-2">
                  <Badge variant={vendor.atm_cash_status === "has_money" ? "success" : vendor.atm_cash_status === "no_money" ? "soon" : "outline"}>
                    {atmCashStatusLabel(vendor.atm_cash_status)}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {vendor.atm_cash_checked_at ? `Confirmado em ${formatDateTime(vendor.atm_cash_checked_at, vendor.timezone)}` : "Ainda sem confirmação"}
                  </span>
                </div>
              )}
              {panelLevel > 0 && vendor.description && <p className="mt-2 line-clamp-2 break-words text-[13px] leading-5 text-muted-foreground">{vendor.description}</p>}
              {panelLevel > 0 && gallery.length > 0 && <div className="mt-2 grid grid-cols-3 gap-2">{gallery.map((path) => <button key={path} type="button" onClick={() => setExpandedImage(gallerySigned.data?.[path] ?? null)} className="overflow-hidden rounded-lg" aria-label="Ampliar fotografia"><img src={gallerySigned.data?.[path] ?? ""} alt={`Fotografia de ${vendor.business_name}`} className="aspect-[4/3] w-full object-cover"/></button>)}</div>}
              {panelLevel > 0 && <p className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
                <span className="line-clamp-2 min-w-0 break-words">{[vendor.address, vendor.municipality].filter(Boolean).join(" — ") || "Morada não indicada"}</span>
                {geo.position && hasCoords(vendor) && (
                  <span className="ml-auto shrink-0 font-semibold text-foreground">
                    {distanceKm(geo.position, [vendor.latitude, vendor.longitude]).toFixed(1)} km
                  </span>
                )}
              </p>}
              {panelLevel > 0 && routing && routeOptions.length > 1 && <div className="mt-3 space-y-2"><p className="text-xs font-semibold tracking-wide text-muted-foreground">PERCURSOS ALTERNATIVOS</p>{routeOptions.map((option,index) => <button key={index} type="button" onClick={() => { setRouteSelectedIndex(index); setRouteInfo({distanceM:option.distanceM,durationS:option.durationS}); }} className={cn("flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left text-sm transition-colors",routeSelectedIndex===index?"border-primary bg-primary/10 shadow-sm":"border-border bg-background hover:bg-surface-raised")}><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor:["#1769d2","#3989e8","#79b5f5"][index]}}/>Rota {index+1}</span><span className="font-medium">{(option.distanceM/1000).toFixed(1)} km · {Math.max(1,Math.round(option.durationS/60))} min</span></button>)}</div>}
              {routing && (
                <p className="mt-3 rounded-xl bg-surface-raised px-3.5 py-3 text-sm" aria-live="polite">
                  {geo.status === "loading"
                    ? "A obter a sua localização…"
                    : geo.message && !geo.position
                      ? geo.message
                      : routeInfo
                        ? <><strong>{(routeInfo.distanceM / 1000).toFixed(1)} km</strong> · cerca de <strong>{Math.max(1, Math.round(routeInfo.durationS / 60))} min</strong> {routeMode === "foot" ? "a pé" : "de carro"}</>
                        : routeError ?? "A calcular o percurso…"}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Button variant="hero" size="sm" asChild>
                  <Link to="/empresa/$id" params={{ id: vendor.id }} onClick={onClose}>
                    {businessProfile(vendor.category).canPublishItems ? "Ver produtos" : "Ver estabelecimento"} <ArrowUpRight />
                  </Link>
                </Button>
                {vendor.phone && (
                  <Button variant="glass" size="sm" className={panelLevel === 2 ? "" : "hidden"} asChild>
                    <a href={`tel:${vendor.phone}`}>
                      <Phone /> Ligar
                    </a>
                  </Button>
                )}
              </div>
              {panelLevel === 2 && relatedVendors.length > 0 && (
                <section className="mt-4 border-t border-border/60 pt-3">
                  <div className="mb-2.5 flex items-end justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-semibold tracking-tight">Mais opções semelhantes</h4>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">Outras opções na mesma categoria</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface-raised px-2 py-1 text-[10px] font-medium text-muted-foreground">{relatedVendors.length} locais</span>
                  </div>
                  <div className="-mx-1 grid grid-cols-2 gap-2 px-1">
                    {relatedVendors.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => { setSelected(item.id); setPanelVisible(true); setPanelLevel(2); setRouting(false); setRouteInfo(null); setRouteOptions([]); }}
                        className="group min-w-0 overflow-hidden rounded-xl border border-border/70 bg-background/75 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label={`Ver ${item.business_name} no mapa`}
                      >
                        <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary/10 via-surface-raised to-highlight/10">
                          {item.image_url && relatedImagesSigned.data?.[item.image_url]
                            ? <img src={relatedImagesSigned.data[item.image_url]} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                            : <div className="flex h-full w-full items-center justify-center text-highlight/80"><Building2 className="h-7 w-7" /></div>}
                          <span className="absolute bottom-1.5 left-1.5 rounded-full border border-white/20 bg-background/90 px-1.5 py-0.5 text-[9px] font-medium text-foreground shadow-sm backdrop-blur">
                            {categoryInfo(item.category).singular}
                          </span>
                        </div>
                        <div className="p-2.5">
                          <p className="line-clamp-1 text-xs font-semibold leading-4 text-foreground">{item.business_name}</p>
                          <p className="mt-1 flex items-center gap-1 text-[10px] leading-4 text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0" />
                            <span className="line-clamp-1 min-w-0">{item.municipality || item.province || item.country_name || "Localização não indicada"}</span>
                          </p>
                          {geo.position && hasCoords(item) && <p className="mt-1 text-[10px] font-medium text-highlight">{distanceKm(geo.position, [item.latitude, item.longitude]).toFixed(1)} km de distância</p>}
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {panelLevel === 2 && relatedVendors.length === 0 && (
                <section className="mt-4 border-t border-border/60 pt-3">
                  <p className="text-xs text-muted-foreground">Ainda não existem outros estabelecimentos desta categoria nesta área.</p>
                </section>
              )}
              <p className="mt-3 border-t border-border/60 pt-2 text-center text-[9px] leading-4 text-muted-foreground">
                Mapa © colaboradores do OpenStreetMap · CARTO
              </p>
            </aside>
          )}
          <div className="pointer-events-auto absolute bottom-[calc(max(6px,env(safe-area-inset-bottom))+68px)] sm:bottom-[calc(max(6px,env(safe-area-inset-bottom))+118px)] right-3 rounded-full border border-border bg-background/90 px-2 py-0.5 text-[10px] text-muted-foreground shadow backdrop-blur">{markers.length} locais</div>
        </div>
      </div>
      {expandedImage && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/95 p-2 sm:p-6" role="dialog" aria-modal="true" aria-label="Fotografia ampliada" onClick={() => setExpandedImage(null)}>
          <button type="button" onClick={() => setExpandedImage(null)} className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white" aria-label="Fechar fotografia"><X className="h-6 w-6"/></button>
          <img src={expandedImage} alt="Fotografia ampliada do estabelecimento" className="max-h-[96dvh] max-w-full object-contain" onClick={(e) => e.stopPropagation()}/>
        </div>
      )}
    </div>
  );
}
