import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";
import { ChevronDown, PackageSearch, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { productCategoriesQuery, productsQuery } from "@/lib/queries";
import { ProductCard } from "@/components/catalog/ProductCard";
import { EmptyState } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const schema = z.object({
  q: z.string().max(120).optional(),
  categoria: z.string().max(60).optional(),
  ordem: z.enum(["recent", "price_asc", "price_desc", "name"]).optional(),
});

export const Route = createFileRoute("/produtos")({
  validateSearch: (s) => schema.parse(s),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) =>
    Promise.all([
      context.queryClient.ensureQueryData(productsQuery({ q: deps.q, category: deps.categoria, sort: deps.ordem, limit: 120 })),
      context.queryClient.ensureQueryData(productCategoriesQuery()),
    ]),
  head: () => ({
    meta: [
      { title: "Produtos e preços | Locapp" },
      { name: "description", content: "Compare preços de produtos publicados por estabelecimentos nas localidades disponíveis." },
      { property: "og:title", content: "Produtos e preços em diferentes regiões — Locapp" },
      { property: "og:description", content: "Pesquise e compare preços publicados pelas empresas na Locapp." },
    ],
  }),
  component: Products,
});

const SORTS = [
  { value: "recent", label: "Mais recentes" },
  { value: "price_asc", label: "Preço: mais baixo" },
  { value: "price_desc", label: "Preço: mais alto" },
  { value: "name", label: "Nome (A–Z)" },
] as const;

/** Products shown per step, so long lists stay light on phones. */
const PAGE_SIZE = 24;

function norm(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function Products() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/produtos" });
  const { data: products } = useSuspenseQuery(
    productsQuery({ q: search.q, category: search.categoria, sort: search.ordem, limit: 120 }),
  );
  const { data: categories } = useSuspenseQuery(productCategoriesQuery());
  const [term, setTerm] = useState(search.q ?? "");
  const [visible, setVisible] = useState(PAGE_SIZE);
  useEffect(() => setVisible(PAGE_SIZE), [search.q, search.categoria, search.ordem]);

  const cheapest = useMemo(() => {
    const best = new Map<string, { id: string; price: number; count: number }>();
    for (const p of products) {
      if (p.price == null) continue;
      const k = norm(p.name);
      const cur = best.get(k);
      if (!cur) best.set(k, { id: p.id, price: p.price, count: 1 });
      else best.set(k, { id: p.price < cur.price ? p.id : cur.id, price: Math.min(p.price, cur.price), count: cur.count + 1 });
    }
    return new Set([...best.values()].filter((v) => v.count > 1).map((v) => v.id));
  }, [products]);

  const set = (patch: Partial<z.infer<typeof schema>>) =>
    navigate({ search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6">
        <div className="max-w-2xl">
          <p className="eyebrow">Locapp / Produtos e preços</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight min-[400px]:text-4xl sm:text-5xl">Compare antes de sair de casa</h1>
          <p className="mt-3 text-muted-foreground">Preços publicados diretamente pelas empresas, com a data da última atualização.</p>
        </div>
        <Button variant="glass" asChild>
          <Link to="/pesquisa-ia" search={search.q ? { q: `Comparar preços de ${search.q}` } : {}}>
            <Sparkles /> Perguntar à IA
          </Link>
        </Button>
      </div>

      <form
        className="bg-panel mt-8 flex flex-col gap-3 rounded-3xl border border-border p-3 md:flex-row md:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          set({ q: term.trim() || undefined });
        }}
      >
        <div className="flex flex-1 items-center gap-3 rounded-2xl bg-background px-4">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Nome do produto, marca ou categoria"
            className="h-12 w-full bg-transparent focus:outline-none"
            aria-label="Pesquisar produtos"
          />
        </div>
        <div className="flex items-center gap-2 md:w-60">
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Select value={search.ordem ?? "recent"} onValueChange={(v) => set({ ordem: v as (typeof SORTS)[number]["value"] })}>
            <SelectTrigger aria-label="Ordenar">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORTS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" variant="hero" size="lg">
          Pesquisar
        </Button>
      </form>

      <div className="scrollbar-none rail-fade -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <Chip active={!search.categoria} onClick={() => set({ categoria: undefined })}>
          Todas
        </Chip>
        {categories.map((c) => (
          <Chip key={c.name} active={search.categoria === c.name} onClick={() => set({ categoria: c.name })}>
            {c.name} <span className="text-muted-foreground">{c.count}</span>
          </Chip>
        ))}
      </div>

      <p className="mt-6 text-sm text-muted-foreground">
        {products.length} produtos{search.q ? ` para “${search.q}”` : ""}
        {search.categoria ? ` em ${search.categoria}` : ""}
      </p>

      {products.length ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.slice(0, visible).map((p) => (
              <ProductCard key={p.id} product={p} cheapest={cheapest.has(p.id)} />
            ))}
          </div>
          {visible < products.length && (
            <div className="mt-8 flex flex-col items-center gap-2">
              <Button variant="glass" size="lg" className="w-full sm:w-auto" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                <ChevronDown /> Mostrar mais produtos
              </Button>
              <p className="text-xs text-muted-foreground">
                A ver {visible} de {products.length}
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="mt-4">
          <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="Sem produtos para esta pesquisa">
            A ausência de resultados não significa que o produto não exista. Experimente outro termo ou pergunte à IA.
          </EmptyState>
        </div>
      )}
    </div>
  );
}

function Chip({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition",
        active ? "border-transparent bg-primary text-primary-foreground" : "border-border bg-surface text-foreground/80 hover:border-highlight/50",
      )}
    >
      {children}
    </button>
  );
}
