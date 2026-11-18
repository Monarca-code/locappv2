import { useMemo, useRef, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  MapPinned,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from "lucide-react";
import { productsQuery, statsQuery, vendorsQuery } from "@/lib/queries";
import { CATEGORIES, hasCoords } from "@/lib/locapp";
import { MapView } from "@/components/map/MapView";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { VendorCard } from "@/components/catalog/VendorCard";
import { ProductCard } from "@/components/catalog/ProductCard";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { EmptyState, SectionHeading } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Locapp | Encontre o que precisa, mais perto de si" },
      {
        name: "description",
        content: "Descubra farmácias e produtos em Luanda, compare preços publicados pelas empresas e pesquise com IA.",
      },
      { property: "og:title", content: "Locapp — Encontre o que precisa, mais perto de si" },
      {
        property: "og:description",
        content: "Farmácias, produtos e preços em Luanda num mapa interativo, com pesquisa inteligente.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(vendorsQuery()),
      context.queryClient.ensureQueryData(productsQuery({ limit: 8 })),
      context.queryClient.ensureQueryData(statsQuery()),
    ]),
  component: Home,
});

const SUGGESTIONS = ["Farmácias abertas 24 horas", "Preço de termómetro digital", "Fraldas para bebé em Talatona"];

function Home() {
  const { data: vendors } = useSuspenseQuery(vendorsQuery());
  const { data: products } = useSuspenseQuery(productsQuery({ limit: 8 }));
  const { data: stats } = useSuspenseQuery(statsQuery());
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [mapOpen, setMapOpen] = useState(false);
  const [mapFocus, setMapFocus] = useState<string | null>(null);
  const [order, setOrder] = useState<"recent" | "older" | "24h">("recent");
  const rail = useRef<HTMLDivElement>(null);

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

  const ordered = useMemo(() => {
    if (order === "24h") return vendors.filter((v) => v.open_24h);
    if (order === "older") return [...vendors].reverse();
    return vendors;
  }, [vendors, order]);

  function submit(q: string) {
    const value = q.trim();
    if (!value) return;
    navigate({ to: "/pesquisa-ia", search: { q: value } });
  }

  function openMap(id: string | null = null) {
    setMapFocus(id);
    setMapOpen(true);
  }

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: "smooth" });

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden border-b border-border/60" aria-labelledby="home-title">
        <MapView className="absolute inset-0 -z-20 opacity-90" markers={markers} interactive={false} zoom={11} />
        <div className="bg-hero-shade absolute inset-0 -z-10" />
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:pb-24">
          <div className="animate-fade-up">
            <span className="glass inline-flex items-center gap-2 rounded-full border border-highlight/30 px-4 py-2">
              <span className="relative flex h-2 w-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-highlight opacity-70" />
                <span className="relative h-2 w-2 rounded-full bg-highlight" />
              </span>
              <span className="eyebrow">Informação local. Decisões melhores.</span>
            </span>
            <h1 id="home-title" className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] text-foreground sm:text-6xl lg:text-7xl">
              Encontre o que precisa.
              <br />
              <span className="text-gradient">Mais perto de si.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-foreground/80">
              Descubra farmácias, compare preços publicados pelas empresas e pergunte à IA. Respostas claras, com fontes para
              confirmar os detalhes.
            </p>

            <form
              className="glass shadow-card mt-8 flex max-w-2xl flex-col gap-2 rounded-3xl border border-border p-2 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                submit(query);
              }}
              role="search"
            >
              <label htmlFor="home-query" className="sr-only">
                O que pretende encontrar?
              </label>
              <div className="flex flex-1 items-center gap-3 rounded-2xl bg-background/60 px-4">
                <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                <input
                  id="home-query"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Procure farmácias, medicamentos, locais…"
                  className="h-14 w-full bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
                  required
                />
              </div>
              <Button type="submit" variant="hero" size="xl">
                <Sparkles /> Pesquisar com IA <ArrowRight />
              </Button>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => submit(s)}
                  className="rounded-full border border-border bg-background/40 px-3 py-1.5 text-sm text-muted-foreground backdrop-blur transition hover:border-highlight/50 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button variant="glass" size="lg" onClick={() => openMap()}>
                <Compass /> Explorar mapa
              </Button>
              <Button variant="glass" size="lg" asChild>
                <Link to="/farmacias">
                  Ver farmácias <ArrowRight />
                </Link>
              </Button>
            </div>
          </div>

          <aside className="bg-panel shadow-card animate-fade-up rounded-[2rem] border border-border p-6 [animation-delay:150ms]">
            <div className="flex items-center justify-between">
              <span className="eyebrow">Agora na Locapp</span>
              <Badge variant="success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Ao vivo
              </Badge>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Stat icon={<Store className="h-5 w-5" />} value={stats.vendors} label="Estabelecimentos" />
              <Stat icon={<Building2 className="h-5 w-5" />} value={stats.products} label="Produtos publicados" />
            </div>
            <ul className="mt-6 space-y-3 text-sm">
              <TrustLine icon={<Sparkles className="h-4 w-4" />} text="Pesquisa inteligente em linguagem natural" />
              <TrustLine icon={<ShieldCheck className="h-4 w-4" />} text="Dados publicados pelas próprias empresas" />
              <TrustLine icon={<Clock3 className="h-4 w-4" />} text="Data de atualização em cada registo" />
            </ul>
            <Link
              to="/para-negocios"
              className="mt-6 flex items-center justify-between rounded-2xl border border-highlight/30 bg-accent/40 px-4 py-3 text-sm font-semibold text-highlight transition hover:bg-accent/70"
            >
              Publicar o meu negócio <ArrowRight className="h-4 w-4" />
            </Link>
          </aside>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" aria-labelledby="cat-title">
        <SectionHeading eyebrow="Categorias" title={<span id="cat-title">Explore por categoria</span>} description="Começamos pela saúde. Mais serviços serão adicionados por fases." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => (c.available ? navigate({ to: "/farmacias" }) : toast(`${c.label} chega em breve à Locapp.`))}
              className={cn(
                "group bg-panel relative flex items-center gap-3 overflow-hidden rounded-2xl border p-4 text-left transition duration-300 hover:-translate-y-0.5",
                c.available ? "border-highlight/50 shadow-ring" : "border-border hover:border-highlight/40",
              )}
            >
              <span
                className={cn(
                  "grid h-11 w-11 shrink-0 place-items-center rounded-xl",
                  c.available ? "bg-brand text-primary-foreground" : "bg-accent/50 text-highlight/80",
                )}
              >
                <CategoryIcon category={c.key} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate font-display font-semibold", c.available ? "text-foreground" : "text-foreground/80")}>
                  {c.label}
                </span>
                <span className="block truncate text-xs text-muted-foreground">{c.hint}</span>
              </span>
              <Badge variant={c.available ? "available" : "soon"} className="hidden sm:inline-flex">
                {c.available ? "Disponível" : "Em breve"}
              </Badge>
            </button>
          ))}
        </div>
      </section>

      {/* NEARBY */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" aria-labelledby="nearby-title">
        <SectionHeading
          eyebrow="Perto de si"
          title={<span id="nearby-title">Estabelecimentos em Luanda</span>}
          description="Empresas com produtos publicados na Locapp. Deslize para ver mais."
          action={
            <div className="flex items-center gap-2">
              <div className="flex rounded-xl border border-border bg-surface/60 p-1" role="group" aria-label="Ordenar estabelecimentos">
                {(
                  [
                    ["recent", "Recentes"],
                    ["older", "Mais antigos"],
                    ["24h", "24/24"],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={order === k}
                    onClick={() => setOrder(k)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-sm font-medium transition",
                      order === k ? "bg-brand text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => scroll(-1)} className="hidden h-10 w-10 place-items-center rounded-xl border border-border bg-surface/60 hover:border-highlight/60 sm:grid" aria-label="Ver anteriores">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" onClick={() => scroll(1)} className="hidden h-10 w-10 place-items-center rounded-xl border border-border bg-surface/60 hover:border-highlight/60 sm:grid" aria-label="Ver seguintes">
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          }
        />
        {ordered.length ? (
          <div ref={rail} className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6">
            {ordered.map((v) => (
              <VendorCard key={v.id} vendor={v} className="w-[85%] shrink-0 snap-start sm:w-[22rem]" onShowOnMap={hasCoords(v) ? () => openMap(v.id) : undefined} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Store className="h-6 w-6" />} title="Ainda sem estabelecimentos nesta vista">
            Experimente outra ordenação ou volte mais tarde.
          </EmptyState>
        )}
      </section>

      {/* FEATURES */}
      <section className="mx-auto grid max-w-7xl gap-5 px-4 pt-20 sm:px-6 lg:grid-cols-2" aria-label="Funcionalidades da Locapp">
        <article className="bg-panel shadow-card relative overflow-hidden rounded-[2rem] border border-border p-8">
          <div className="grid-lines pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(circle_at_100%_0%,black,transparent_60%)]" />
          <p className="eyebrow">Serviço disponível</p>
          <h2 className="mt-3 font-display text-3xl font-bold">Farmácias ao seu alcance</h2>
          <p className="mt-3 max-w-md text-muted-foreground">Encontre farmácias, consulte preços registados e veja quando a informação foi atualizada.</p>
          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2">
            {["Localização no mapa", "Filtro 24/24", "Preços submetidos pelas farmácias", "Disponibilidade declarada"].map((t) => (
              <li key={t} className="flex items-center gap-2 text-sm text-foreground/90">
                <BadgeCheck className="h-4 w-4 text-highlight" /> {t}
              </li>
            ))}
          </ul>
          <Button variant="hero" size="lg" className="mt-8" asChild>
            <Link to="/farmacias">
              Explorar farmácias <ArrowRight />
            </Link>
          </Button>
        </article>
        <article className="relative overflow-hidden rounded-[2rem] border border-highlight/30 bg-accent/30 p-8">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/30 blur-3xl" />
          <div className="relative">
            <span className="bg-brand inline-grid h-12 w-12 place-items-center rounded-2xl text-primary-foreground shadow-glow">
              <Sparkles className="h-6 w-6" />
            </span>
            <h2 className="mt-5 font-display text-3xl font-bold">Pesquisa inteligente</h2>
            <p className="mt-3 max-w-md text-foreground/80">
              Pergunte como falaria com alguém: a IA procura nos produtos e empresas da Locapp, compara preços e indica as fontes.
            </p>
            <div className="mt-6 rounded-2xl border border-border bg-background/50 p-4 text-sm">
              <p className="text-muted-foreground">“Onde encontro um termómetro digital mais barato?”</p>
              <p className="mt-2 text-foreground">
                → Compara os preços publicados e mostra a empresa, o local e a data de atualização.
              </p>
            </div>
            <Button variant="glass" size="lg" className="mt-6" asChild>
              <Link to="/pesquisa-ia">
                Abrir pesquisa IA <ArrowRight />
              </Link>
            </Button>
          </div>
        </article>
      </section>

      {/* PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6" aria-labelledby="products-title">
        <SectionHeading
          eyebrow="Catálogo"
          title={<span id="products-title">Produtos publicados</span>}
          description="Preços declarados pelas empresas. Confirme sempre antes de se deslocar."
          action={
            <Button variant="glass" asChild>
              <Link to="/produtos">
                Ver todos <ArrowRight />
              </Link>
            </Button>
          }
        />
        {products.length ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<RefreshCw className="h-6 w-6" />} title="Ainda sem produtos publicados" />
        )}
      </section>

      {/* MAP CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-border">
          <MapView className="absolute inset-0 -z-20" markers={markers} interactive={false} zoom={11} />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/85 to-background/20" />
          <div className="max-w-xl p-8 sm:p-12">
            <MapPinned className="h-8 w-8 text-highlight" />
            <h2 className="mt-4 font-display text-3xl font-bold">Veja Luanda no mapa</h2>
            <p className="mt-3 text-muted-foreground">Navegue pelas ruas, encontre estabelecimentos e calcule a distância a partir da sua localização.</p>
            <Button variant="hero" size="lg" className="mt-6" onClick={() => openMap()}>
              <Compass /> Abrir mapa
            </Button>
          </div>
        </div>
      </section>

      <FullscreenMap open={mapOpen} onClose={() => setMapOpen(false)} vendors={vendors} initialSelectedId={mapFocus} />
    </>
  );
}

function Stat({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/40 p-4">
      <span className="text-highlight">{icon}</span>
      <p className="mt-2 font-display text-3xl font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

function TrustLine({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3 text-foreground/85">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/60 text-highlight">{icon}</span>
      {text}
    </li>
  );
}
