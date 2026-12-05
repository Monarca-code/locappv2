import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery, keepPreviousData } from "@tanstack/react-query";
import { Crosshair, Loader2, Maximize2, Search, Store } from "lucide-react";
import { vendorsQuery } from "@/lib/queries";
import { distanceKm, hasCoords } from "@/lib/locapp";
import { MapView } from "@/components/map/MapView";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { VendorCard } from "@/components/catalog/VendorCard";
import { EmptyState } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useGeolocation } from "@/hooks/use-geolocation";

export const Route = createFileRoute("/farmacias")({
  head: () => ({
    meta: [
      { title: "Farmácias no país | Locapp" },
      { name: "description", content: "Encontre farmácias e lojas de saúde no país no mapa, com filtro 24/24 e produtos publicados." },
      { property: "og:title", content: "Farmácias no país — Locapp" },
      { property: "og:description", content: "Mapa de farmácias no país com preços e produtos publicados pelas próprias farmácias." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(vendorsQuery({ category: "farmacia" })),
  component: Pharmacies,
});

function Pharmacies() {
  const { data: initial } = useSuspenseQuery(vendorsQuery({ category: "farmacia" }));
  const [term, setTerm] = useState("");
  const [applied, setApplied] = useState("");
  const [open24, setOpen24] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const geo = useGeolocation();

  const filtered = useQuery({
    ...vendorsQuery({ category: "farmacia", q: applied || undefined, open24: open24 || undefined }),
    placeholderData: keepPreviousData,
    enabled: !!applied || open24,
  });
  const base = applied || open24 ? (filtered.data ?? initial) : initial;

  const vendors = useMemo(() => {
    if (!geo.position) return base;
    const pos = geo.position;
    return [...base].sort((a, b) => {
      const da = hasCoords(a) ? distanceKm(pos, [a.latitude, a.longitude]) : Infinity;
      const db = hasCoords(b) ? distanceKm(pos, [b.latitude, b.longitude]) : Infinity;
      return da - db;
    });
  }, [base, geo.position]);

  const markers = useMemo(
    () => vendors.filter(hasCoords).map((v) => ({ id: v.id, lat: v.latitude as number, lng: v.longitude as number, title: v.business_name, subtitle: v.municipality, category: v.category })),
    [vendors],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Locapp / Farmácias</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight min-[400px]:text-4xl sm:text-5xl">Encontre uma farmácia</h1>
        <p className="mt-3 text-muted-foreground">Veja as farmácias registadas no mapa. A sua localização só é usada se carregar em “Perto de mim”.</p>
      </div>

      <form
        className="bg-panel mt-8 flex flex-col gap-3 rounded-3xl border border-border p-3 md:flex-row md:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          setApplied(term.trim());
        }}
      >
        <div className="flex flex-1 items-center gap-3 rounded-2xl bg-background px-4">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Nome da farmácia ou zona (ex.: Talatona)"
            className="h-12 w-full bg-transparent focus:outline-none"
            aria-label="Pesquisar farmácias"
          />
        </div>
        <label className="flex items-center gap-2.5 px-2 text-sm font-medium">
          <Switch checked={open24} onCheckedChange={setOpen24} /> Apenas 24/24
        </label>
        <Button type="button" variant="glass" size="lg" onClick={geo.locate} disabled={geo.status === "loading"}>
          {geo.status === "loading" ? <Loader2 className="animate-spin" /> : <Crosshair />} Perto de mim
        </Button>
        <Button type="submit" variant="hero" size="lg">
          {filtered.isFetching ? <Loader2 className="animate-spin" /> : <Search />} Pesquisar
        </Button>
      </form>
      {geo.message && <p className="mt-2 text-sm text-warning">{geo.message}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative h-[420px] overflow-hidden rounded-3xl border border-border lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]">
          <MapView className="h-full w-full" markers={markers} selectedId={selected} onMarkerClick={setSelected} userLocation={geo.position} fitToMarkers />
          <Button variant="glass" size="sm" className="absolute right-3 top-3 z-[1100]" onClick={() => setFull(true)}>
            <Maximize2 /> Ecrã inteiro
          </Button>
        </div>
        <section aria-label="Farmácias registadas">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Farmácias registadas</h2>
            <span className="text-sm text-muted-foreground">{vendors.length} resultados</span>
          </div>
          {vendors.length ? (
            <div className="grid gap-4">
              {vendors.map((v) => (
                <VendorCard
                  key={v.id}
                  vendor={v}
                  className={selected === v.id ? "border-highlight/70 shadow-ring" : undefined}
                  distance={geo.position && hasCoords(v) ? distanceKm(geo.position, [v.latitude, v.longitude]) : null}
                  onShowOnMap={hasCoords(v) ? () => { setSelected(v.id); setFull(true); } : undefined}
                />
              ))}
            </div>
          ) : (
            <EmptyState icon={<Store className="h-6 w-6" />} title="Nenhuma farmácia encontrada">
              Não mostramos estabelecimentos fictícios fora da demonstração. Tente outra zona ou remova o filtro 24/24.
            </EmptyState>
          )}
        </section>
      </div>

      <FullscreenMap open={full} onClose={() => setFull(false)} vendors={vendors} initialSelectedId={selected} />
    </div>
  );
}
