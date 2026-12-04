import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, ChevronUp, Crosshair, Loader2, MapPin, Navigation, Phone, X } from "lucide-react";
import { MapView } from "./MapView";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGeolocation } from "@/hooks/use-geolocation";
import { directionsUrl, distanceKm, hasCoords, type PublicVendor } from "@/lib/locapp";

export function FullscreenMap({
  open,
  onClose,
  vendors,
  initialSelectedId,
}: {
  open: boolean;
  onClose: () => void;
  vendors: PublicVendor[];
  initialSelectedId?: string | null;
}) {
  const [selected, setSelected] = useState<string | null>(initialSelectedId ?? null);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [panelVisible, setPanelVisible] = useState(true);
  const geo = useGeolocation();

  useEffect(() => {
    if (open) {
      setSelected(initialSelectedId ?? null);
      setDetailsExpanded(false);
      setPanelVisible(true);
    }
  }, [open, initialSelectedId]);

  useEffect(() => {
    setDetailsExpanded(false);
  }, [selected]);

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
        subtitle: v.municipality,
      })),
    [vendors],
  );
  const vendor = vendors.find((v) => v.id === selected) ?? null;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Mapa em ecrã inteiro">
      <header className="glass flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo compact />
          <span className="hidden text-sm text-muted-foreground sm:inline">· Explorar mapa</span>
        </div>
        <Button variant="glass" size="sm" onClick={onClose} aria-label="Fechar mapa e voltar">
          <X /> Fechar mapa
        </Button>
      </header>

      <div className="relative min-h-0 flex-1">
        <MapView
          className="absolute inset-0"
          markers={markers}
          selectedId={selected}
          onMarkerClick={(id) => {
            setSelected(id);
            setPanelVisible(true);
          }}
          userLocation={geo.position}
          fitToMarkers={!initialSelectedId}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex flex-col items-center gap-2 p-2 sm:items-start sm:p-3">
          {vendor && panelVisible && (
            <aside
              className={`bg-panel shadow-card pointer-events-auto w-full max-w-[min(22rem,calc(100vw-1rem))] overflow-y-auto overscroll-contain rounded-xl border border-border p-2 ${detailsExpanded ? "max-h-[22svh] sm:max-h-[min(28vh,14rem)]" : "h-12"}`}
              aria-label={`Detalhes de ${vendor.business_name}`}
            >
              <div className="flex h-7 items-center gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-sm font-semibold leading-tight">{vendor.business_name}</h3>
                  {detailsExpanded && vendor.business_type && (
                    <p className="truncate text-[11px] text-highlight/90">{vendor.business_type}</p>
                  )}
                </div>
                {vendor.is_demo && detailsExpanded && <Badge variant="demo">Demonstração</Badge>}
                {hasCoords(vendor) && (
                  <Button variant="hero" size="sm" className="h-7 px-2 text-xs" asChild>
                    <a href={directionsUrl(vendor.latitude, vendor.longitude)} target="_blank" rel="noreferrer">
                      <Navigation className="mr-1 h-3.5 w-3.5" /> Rota
                    </a>
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => setDetailsExpanded((value) => !value)}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label={detailsExpanded ? "Recolher detalhes" : "Expandir detalhes"}
                  aria-expanded={detailsExpanded}
                >
                  {detailsExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelVisible(false)}
                  className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                  aria-label="Ocultar painel da empresa sem limpar a seleção do mapa"
                  title="Ocultar painel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {detailsExpanded && (
                <div className="mt-2 border-t border-border pt-2">
                  <p className="flex items-start gap-2 text-xs text-muted-foreground">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-highlight" />
                    <span className="min-w-0 flex-1">
                      {[vendor.address, vendor.municipality].filter(Boolean).join(" — ") || "Morada não indicada"}
                    </span>
                    {geo.position && hasCoords(vendor) && (
                      <span className="shrink-0 font-semibold text-foreground">
                        {distanceKm(geo.position, [vendor.latitude, vendor.longitude]).toFixed(1)} km
                      </span>
                    )}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button variant="hero" size="sm" asChild>
                      <Link to="/empresa/$id" params={{ id: vendor.id }} onClick={onClose}>
                        Ver produtos <ArrowUpRight />
                      </Link>
                    </Button>
                    {vendor.phone && (
                      <Button variant="glass" size="sm" asChild>
                        <a href={`tel:${vendor.phone}`}>
                          <Phone /> Ligar
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </aside>
          )}

          {vendor && !panelVisible && (
            <button
              type="button"
              onClick={() => setPanelVisible(true)}
              className="pointer-events-auto flex h-9 max-w-[min(22rem,calc(100vw-1rem))] items-center gap-2 rounded-full border border-border bg-panel px-3 text-xs font-medium shadow-card"
              aria-label={`Mostrar painel de ${vendor.business_name}`
              }
            >
              <span className="max-w-48 truncate">{vendor.business_name}</span>
              <Navigation className="h-3.5 w-3.5" />
              Mostrar empresa
            </button>
          )}

          <div className="glass pointer-events-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-border p-1.5">
            <p className="px-1 text-[11px] text-muted-foreground">
              {geo.message ?? `${markers.length} estabelecimentos no mapa`}
            </p>
            <Button variant="hero" size="sm" className="h-8 px-2 text-xs" onClick={geo.locate} disabled={geo.status === "loading"}>
              {geo.status === "loading" ? <Loader2 className="animate-spin" /> : <Crosshair />}
              <span className="hidden sm:inline">Usar a minha localização</span>
              <span className="sm:hidden">Minha localização</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
