import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Crosshair, Loader2, MapPin, Navigation, Phone, X } from "lucide-react";
import { MapView } from "./MapView";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGeolocation } from "@/hooks/use-geolocation";
import { directionsUrl, distanceKm, hasCoords, type PublicVendor } from "@/lib/locapp";
import { cn } from "@/lib/utils";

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
  const geo = useGeolocation();

  useEffect(() => {
    if (open) {
      setSelected(initialSelectedId ?? null);
      setDetailsExpanded(false);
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
      <header className="glass flex h-16 items-center justify-between gap-3 border-b border-border px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo compact />
          <span className="hidden text-sm text-muted-foreground sm:inline">· Explorar mapa</span>
        </div>
        <Button variant="glass" onClick={onClose} aria-label="Fechar mapa e voltar">
          <X /> Fechar mapa
        </Button>
      </header>

      <div className="relative flex-1 min-h-0">
        <MapView
          className="absolute inset-0"
          markers={markers}
          selectedId={selected}
          onMarkerClick={setSelected}
          userLocation={geo.position}
          fitToMarkers={!initialSelectedId}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[500] flex flex-col items-center gap-2 p-2 sm:items-start sm:p-4">
          {vendor && (
            <aside
              className={cn(
                "bg-panel shadow-card pointer-events-auto w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-border p-3",
                "max-h-[38svh] sm:max-h-[min(42vh,22rem)]",
              )}
              aria-label={`Detalhes de ${vendor.business_name}`}
            >
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  {vendor.is_demo && <Badge variant="demo" className="mb-1">Demonstração</Badge>}
                  <h3 className="truncate font-display text-base font-semibold">{vendor.business_name}</h3>
                  {vendor.business_type && <p className="truncate text-xs text-highlight/90">{vendor.business_type}</p>}
                </div>
                {hasCoords(vendor) && (
                  <Button variant="glass" size="sm" asChild>
                    <a href={directionsUrl(vendor.latitude, vendor.longitude)} target="_blank" rel="noreferrer">
                      <Navigation /> Rota
                    </a>
                  </Button>
                )}
                <button type="button" onClick={() => setSelected(null)} className="shrink-0 rounded-lg p-2 text-muted-foreground hover:text-foreground" aria-label="Fechar detalhes">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setDetailsExpanded((value) => !value)}
                aria-expanded={detailsExpanded}
              >
                {detailsExpanded ? "Mostrar menos" : "Ver detalhes da empresa"}
                <span aria-hidden="true">{detailsExpanded ? "⌃" : "⌄"}</span>
              </button>

              {detailsExpanded && (
                <div className="border-t border-border pt-3">
                  <p className="flex items-start gap-2 text-sm text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
                    <span className="min-w-0 flex-1">
                      {[vendor.address, vendor.municipality].filter(Boolean).join(" — ") || "Morada não indicada"}
                    </span>
                    {geo.position && hasCoords(vendor) && (
                      <span className="shrink-0 font-semibold text-foreground">
                        {distanceKm(geo.position, [vendor.latitude, vendor.longitude]).toFixed(1)} km
                      </span>
                    )}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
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

          <div className="glass pointer-events-auto flex w-fit max-w-full flex-wrap items-center gap-2 rounded-xl border border-border p-2">
            <p className="text-xs text-muted-foreground">
              {geo.message ?? `${markers.length} estabelecimentos no mapa`}
            </p>
            <Button variant="hero" size="sm" onClick={geo.locate} disabled={geo.status === "loading"}>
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
