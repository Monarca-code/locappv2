import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Compass,
  MapPinned,
  Search,
  Sparkles,
} from "lucide-react";
import { productsQuery, statsQuery, vendorsQuery } from "@/lib/queries";
import { CATEGORIES, hasCoords } from "@/lib/locapp";
import { CategoryGrid } from "@/components/catalog/CategoryGrid";
import { CardRail } from "@/components/catalog/CardRail";
import { MapView } from "@/components/map/MapView";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { VendorCard } from "@/components/catalog/VendorCard";
import { ProductCard } from "@/components/catalog/ProductCard";
import { EmptyState, SectionHeading } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Locapp | Encontre o que precisa, mais perto de si" },
      {
        name: "description",
        content: "Descubra farmácias e produtos no país, compare preços publicados pelas empresas e pesquise com IA.",
      },
      { property: "og:title", content: "Locapp — Encontre o que precisa, mais perto de si" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:description",
        content: "Farmácias, produtos e preços no país num mapa interativo, com pesquisa inteligente.",
      },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(vendorsQuery()),
      context.queryClient.ensureQueryData(productsQuery({ limit: 12 })),
      context.queryClient.ensureQueryData(statsQuery()),
    ]),
  component: Home,
});

const SUGGESTIONS = ["Farmácias abertas 24 horas", "Preço de termómetro digital", "Fraldas para bebé perto de mim"];

function Home() {
  const { data: vendors } = useSuspenseQuery(vendorsQuery());
  const { data: products } = useSuspenseQuery(productsQuery({ limit: 12 }));
  const { data: stats } = useSuspenseQuery(statsQuery());
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const featuredCategory = CATEGORIES[0]!;
  const [mapOpen, setMapOpen] = useState(false);
  const [mapFocus, setMapFocus] = useState<string | null>(null);

  const markers = useMemo(
    () =>
      vendors.filter(hasCoords).map((v) => ({
        id: v.id,
        lat: v.latitude as number,
        lng: v.longitude as number,
        title: v.business_name,
        subtitle: v.municipality,
        category: v.category,
      })),
    [vendors],
  );

  function submit(q: string) {
    const value = q.trim();
    if (!value) return;
    navigate({ to: "/pesquisa-ia", search: { q: value } });
  }

  function openMap(id: string | null = null) {
    setMapFocus(id);
    setMapOpen(true);
  }

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden border-b border-border" aria-labelledby="home-title">
        <MapView className="absolute inset-0 -z-20" markers={markers} interactive={false} zoom={11} />
        <div className="bg-hero-shade absolute inset-0 -z-10" />
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 id="home-title" className="font-display text-3xl font-bold leading-tight text-foreground sm:text-5xl">Encontre o que precisa.<br /><span className="text-gradient">Mais perto de si.</span></h1>
            <p className="mt-3 text-sm text-foreground/80 sm:text-base">Pesquise produtos, preços e estabelecimentos no país.</p>
            <form className="shadow-card mt-6 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 sm:flex-row" onSubmit={(e) => { e.preventDefault(); submit(query); }} role="search">
              <label htmlFor="home-query" className="sr-only">O que pretende encontrar?</label>
              <div className="flex flex-1 items-center gap-3 rounded-xl border border-input bg-background px-4 focus-within:border-highlight/60">
                <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
                <input id="home-query" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="O que procura hoje?" className="h-12 w-full min-w-0 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none" required />
              </div>
              <Button type="submit" variant="hero" size="xl" className="h-12"><Sparkles /> Pesquisar com IA <ArrowRight /></Button>
            </form>
            <div className="mt-3 flex flex-nowrap justify-center gap-2">
              <Button
                variant="glass"
                size="lg"
                className="h-11 w-[calc((100vw-2.5rem)/2)] max-w-40 min-w-0 shrink-0 gap-1.5 px-2 text-sm sm:w-40 sm:gap-2 sm:px-4"
                onClick={() => openMap()}
              >
                <Compass /> <span>Ver mapa</span>
              </Button>
              <Button
                variant="glass"
                size="lg"
                className="h-11 w-[calc((100vw-2.5rem)/2)] max-w-40 min-w-0 shrink-0 gap-1.5 px-2 text-sm sm:w-40 sm:gap-2 sm:px-4"
                asChild
              >
                <a href="#categorias"><span className="min-w-0 truncate">Explorar categorias</span><ArrowRight /></a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section id="categorias" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10" aria-labelledby="cat-title">
        <SectionHeading eyebrow="Categorias" title={<span id="cat-title">Explore por categoria</span>} description="Saúde, alimentação, comércio, alojamento e serviços. Novas áreas abrem à medida que as empresas se registam." />
        <CategoryGrid counts={stats.categories} />
      </section>

      {/* NEARBY */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10" aria-labelledby="nearby-title">
        <SectionHeading
          eyebrow="Perto de si"
          title={<span id="nearby-title">Estabelecimentos no país</span>}
          description="Consulte os estabelecimentos registados e os dados publicados."
          action={<Button variant="glass" asChild><Link to="/estabelecimentos">Ver todos <ArrowRight /></Link></Button>}
        />
        {vendors.length ? (
          <CardRail>
            {vendors.map((v) => (
              <VendorCard key={v.id} vendor={v} className="w-[80%] max-w-[19rem] shrink-0 snap-start sm:w-[19rem]" onShowOnMap={hasCoords(v) ? () => openMap(v.id) : undefined} />
            ))}
          </CardRail>
        ) : (
          <EmptyState title="Ainda não há estabelecimentos publicados">Os estabelecimentos aparecerão aqui quando forem aprovados e publicados.</EmptyState>
        )}
      </section>

      {/* PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10" aria-labelledby="products-title">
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
          <CardRail>
            {products.map((p) => (
              <ProductCard key={p.id} product={p} compact className="w-[46%] max-w-[12rem] shrink-0 snap-start sm:w-[12rem]" />
            ))}
          </CardRail>
        ) : (
          <EmptyState title="Ainda não há produtos publicados" />
        )}
      </section>

      <FullscreenMap open={mapOpen} onClose={() => setMapOpen(false)} vendors={vendors} initialSelectedId={mapFocus} />
    </>
  );
}

