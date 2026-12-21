import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { Crosshair, Loader2, MapPinned, Search, Store } from "lucide-react";
import { statsQuery, vendorsQuery } from "@/lib/queries";
import { CATEGORIES, categoryInfo, distanceKm, hasCoords, type CategoryKey } from "@/lib/locapp";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { VendorCard } from "@/components/catalog/VendorCard";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { EmptyState } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { useGeolocation } from "@/hooks/use-geolocation";
import { cn } from "@/lib/utils";

const KEYS = CATEGORIES.map((c) => c.key) as [CategoryKey, ...CategoryKey[]];

const searchSchema = z.object({
  categoria: z.enum(KEYS).optional().catch(undefined),
  q: z.string().max(120).optional().catch(undefined),
});

export const Route = createFileRoute("/estabelecimentos")({
  validateSearch: (s) => searchSchema.parse(s),
  loaderDeps: ({ search }) => ({ categoria: search.categoria, q: search.q }),
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(vendorsQuery({ category: deps.categoria, q: deps.q })),
      context.queryClient.ensureQueryData(statsQuery()),
    ]),
  head: () => ({
    meta: [
      { title: "Estabelecimentos | Locapp" },
      {
        name: "description",
        content: "Farmácias, restaurantes, supermercados, lojas, hotéis, clínicas, reboques e caixas automáticos (ATM) em diferentes países, num só mapa.",
      },
      { property: "og:title", content: "Estabelecimentos — Locapp" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:description", content: "Descubra estabelecimentos de várias áreas em diferentes países, com mapa, contactos e produtos publicados." },
    ],
  }),
  component: Establishments,
});

function Establishments() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/estabelecimentos" });
  const { data: base } = useSuspenseQuery(vendorsQuery({ category: search.categoria, q: search.q }));
  const { data: stats } = useSuspenseQuery(statsQuery());
  const [term, setTerm] = useState(search.q ?? "");
  const [selected, setSelected] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const geo = useGeolocation();
  const active = search.categoria ? categoryInfo(search.categoria) : null;

  const vendors = useMemo(() => {
    if (!geo.position) return base;
    const pos = geo.position;
    return [...base].sort((a, b) => {
      const da = hasCoords(a) ? distanceKm(pos, [a.latitude, a.longitude]) : Infinity;
      const db = hasCoords(b) ? distanceKm(pos, [b.latitude, b.longitude]) : Infinity;
      return da - db;
    });
  }, [base, geo.position]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="eyebrow">Locapp / Estabelecimentos</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight min-[400px]:text-4xl sm:text-5xl">{active ? active.label : "Todos os estabelecimentos"}</h1>
        <p className="mt-3 text-muted-foreground">
          {active
            ? `${active.hint} nas localidades disponíveis. Contactos, localização e produtos publicados pelas próprias empresas.`
            : "Farmácias, restaurantes, supermercados, lojas, hotéis, clínicas e outros serviços das regiões disponíveis num só lugar."}
        </p>
      </div>

      {/* Category chips */}
      <div className="relative z-20 scrollbar-none rail-fade -mx-4 mt-6 mb-2 flex touch-pan-x gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:mx-0 sm:mt-8 sm:mb-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar por área">
        <Chip active={!search.categoria} onClick={() => navigate({ search: (s) => ({ ...s, categoria: undefined }) })}>
          Todos <span className="text-xs opacity-70">{stats.vendors}</span>
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.key} active={search.categoria === c.key} onClick={() => navigate({ search: (s) => ({ ...s, categoria: c.key }) })}>
            <CategoryIcon category={c.key} className="h-4 w-4" />
            {c.label}
            <span className="text-xs opacity-70">{stats.categories[c.key] ?? 0}</span>
          </Chip>
        ))}
      </div>

      <form
        className="bg-panel relative z-10 mt-0 flex flex-col gap-3 rounded-3xl border border-border p-3 md:mt-4 md:flex-row md:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          navigate({ search: (s) => ({ ...s, q: term.trim() || undefined }) });
        }}
      >
        <div className="flex flex-1 items-center gap-3 rounded-2xl bg-background px-4">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Nome, especialidade ou cidade / localidade"
            className="h-12 w-full bg-transparent focus:outline-none"
            aria-label="Pesquisar estabelecimentos"
          />
        </div>
        <Button type="button" variant="glass" size="lg" onClick={geo.locate} disabled={geo.status === "loading"}>
          {geo.status === "loading" ? <Loader2 className="animate-spin" /> : <Crosshair />} Perto de mim
        </Button>
        <Button type="submit" variant="hero" size="lg">
          <Search /> Pesquisar
        </Button>
      </form>
      {geo.message && <p className="mt-2 text-sm text-warning">{geo.message}</p>}

      <div className="mt-6">
        <section aria-label="Estabelecimentos">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold">{active ? active.label : "Estabelecimentos"} registados</h2>
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">{vendors.length} resultados</span>
              <Button variant="glass" size="sm" onClick={() => { setSelected(null); setFull(true); }}><MapPinned /> Ver no mapa</Button>
            </div>
          </div>
          {vendors.length ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
            <EmptyState
              icon={active ? <CategoryIcon category={active.key} className="h-6 w-6" /> : <Store className="h-6 w-6" />}
              title={search.q ? "Nenhum resultado para esta pesquisa" : `Ainda não há ${active ? active.label.toLowerCase() : "estabelecimentos"} na Locapp`}
            >
              {search.q ? (
                "Tente outro nome ou zona das regiões disponíveis."
              ) : (
                <>
                  Esta área chega em breve.{" "}
                  <Link to="/para-negocios" className="font-semibold text-highlight">
                    Tem um negócio deste tipo? Registe-o gratuitamente →
                  </Link>
                </>
              )}
            </EmptyState>
          )}
        </section>
      </div>

      <FullscreenMap open={full} onClose={() => setFull(false)} vendors={vendors} initialSelectedId={selected} />
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
        active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-surface text-foreground hover:border-highlight/50",
      )}
    >
      {children}
    </button>
  );
}
