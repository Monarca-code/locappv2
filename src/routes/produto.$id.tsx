import { useState, type ReactNode } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { BadgeCheck, Boxes, Clock3, MapPin, MessageCircle, Navigation, Phone, Scale, Store, Tag } from "lucide-react";
import { productQuery } from "@/lib/queries";
import {
  PRODUCT_CATEGORIES,
  businessTypeLabel,
  formatDate,
  formatPrice,
  hasCoords,
  mediaUrl,
  whatsappUrl,
} from "@/lib/locapp";
import { MapView } from "@/components/map/MapView";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { ProductCard } from "@/components/catalog/ProductCard";
import { CategoryIcon, ProductIcon } from "@/components/catalog/CategoryIcon";
import { EmptyState } from "@/components/catalog/SectionHeading";
import { BackLink } from "@/components/site/BackLink";
import { ShareButton } from "@/components/site/ShareButton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/produto/$id")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const data = await context.queryClient.ensureQueryData(productQuery(params.id));
    if (!data) throw notFound();
    return {
      name: data.product.name,
      vendor: data.vendor?.business_name ?? null,
      price: formatPrice(data.product.price, data.product.currency),
    };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Produto";
    const where = loaderData?.vendor ? ` em ${loaderData.vendor}` : "";
    return {
      meta: [
        { title: `${name}${where} | Locapp` },
        { name: "description", content: `${name}${where}: ${loaderData?.price ?? ""}. Veja a localização, contactos e compare preços nas localidades disponíveis na Locapp.` },
        { property: "og:title", content: `${name} — ${loaderData?.price ?? "Locapp"}` },
        { property: "og:description", content: `Disponível${where}. Compare preços e consulte a localização no mapa.` },
        { property: "og:type", content: "product" },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24">
      <EmptyState title="Produto não encontrado">
        Este produto já não está publicado.{" "}
        <Link to="/produtos" className="text-highlight">
          Ver todos os produtos
        </Link>
      </EmptyState>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(productQuery(id));
  const [active, setActive] = useState(0);
  const [routeOpen, setRouteOpen] = useState(false);
  if (!data) return null;
  const { product, vendor, similar, moreFromVendor } = data;
  const images = (product.image_urls ?? []).map((u) => mediaUrl(u)).filter((u): u is string => !!u);
  const cat = product.category ?? "";
  const isFood = PRODUCT_CATEGORIES.restaurante.includes(cat) && cat !== "Outros";
  const message = `Olá! Vi "${product.name}" na Locapp. Ainda está disponível?`;

  // Price comparison: this offer plus the same product at other establishments.
  const offers = [product, ...similar].filter((p) => p.price !== null);
  const cheapest = offers.length > 1 ? offers.reduce((a, b) => (Number(b.price) < Number(a.price) ? b : a)) : null;
  const isCheapest = cheapest?.id === product.id;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <BackLink fallback="/produtos" />

      <section className="mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]">
        {/* Gallery */}
        <div>
          <div className="grid-lines relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface">
            {images.length ? (
              <img src={images[active]} alt={product.name} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center">
                <div className="grid h-24 w-24 place-items-center rounded-3xl border border-border bg-surface-raised text-highlight">
                  <ProductIcon category={product.category} className="h-10 w-10" />
                </div>
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-1.5">
              {product.is_demo && <Badge variant="demo">Demonstração</Badge>}
              {isCheapest && <Badge variant="success">Melhor preço</Badge>}
            </div>
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Fotografias">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActive(i)}
                  aria-label={`Ver fotografia ${i + 1}`}
                  aria-pressed={i === active}
                  className={cn(
                    "h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 transition",
                    i === active ? "border-highlight" : "border-transparent opacity-70 hover:opacity-100",
                  )}
                >
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="bg-panel shadow-card flex min-w-0 flex-col rounded-3xl border border-border p-5 sm:p-8">
          {product.category && <p className="eyebrow">{product.category}</p>}
          <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-4xl">{product.name}</h1>
          {product.brand && <p className="mt-1 text-muted-foreground">{product.brand}</p>}

          <div className="mt-6 flex min-w-0 flex-wrap items-start gap-3">
            <p className="min-w-0 max-w-full whitespace-normal break-words [overflow-wrap:anywhere] font-display text-[clamp(1.65rem,7vw,2.25rem)] font-extrabold leading-tight text-foreground">{formatPrice(product.price, product.currency)}</p>
            {product.available ? (
              <Badge variant="available" className="mb-1.5">
                <BadgeCheck className="h-3 w-3" /> Disponível
              </Badge>
            ) : (
              <Badge variant="soon" className="mb-1.5">
                Indisponível
              </Badge>
            )}
          </div>
          {product.price === null && <p className="mt-1 text-sm text-muted-foreground">A empresa ainda não publicou o preço. Contacte para saber.</p>}

          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {product.detail && <Info icon={<Tag className="h-4 w-4" />} label={isFood ? "Preparação / porção" : "Dosagem / apresentação"} value={product.detail} />}
            {product.stock_quantity !== null && <Info icon={<Boxes className="h-4 w-4" />} label="Stock declarado" value={`${product.stock_quantity} un.`} />}
            {formatDate(product.updated_at) && <Info icon={<Clock3 className="h-4 w-4" />} label="Atualizado a" value={formatDate(product.updated_at)!} />}
            {vendor && (
              <Info
                icon={<MapPin className="h-4 w-4" />}
                label="Onde"
                value={[vendor.business_name, vendor.municipality].filter(Boolean).join(" · ")}
              />
            )}
          </dl>

          {product.description && <p className="mt-6 whitespace-pre-line text-foreground/80">{product.description}</p>}

          <div className="mt-auto grid grid-cols-2 gap-2 pt-8 sm:flex sm:flex-wrap">
            {vendor?.whatsapp && (
              <Button variant="hero" className="col-span-2 sm:col-span-1" asChild>
                <a href={whatsappUrl(vendor.whatsapp, message, vendor.country_code)} target="_blank" rel="noreferrer">
                  <MessageCircle /> Perguntar no WhatsApp
                </a>
              </Button>
            )}
            {vendor?.phone && (
              <Button variant={vendor.whatsapp ? "glass" : "hero"} asChild>
                <a href={`tel:${vendor.phone}`}>
                  <Phone /> Ligar
                </a>
              </Button>
            )}
            {vendor && hasCoords(vendor) && (
              <Button variant="glass" asChild>
                <button type="button" onClick={() => setRouteOpen(true)}>
                  <Navigation /> Rota
                </button>
              </Button>
            )}
            <ShareButton title={product.name} text={`${product.name} na Locapp`} className="last:odd:col-span-2" />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Preço e stock declarados pela empresa. Confirme antes de se deslocar.</p>
        </div>
      </section>

      {/* Price comparison */}
      <section className="mt-12" aria-labelledby="compare-title">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-raised text-highlight">
            <Scale className="h-5 w-5" />
          </span>
          <div>
            <h2 id="compare-title" className="font-display text-xl font-bold sm:text-2xl">
              Compare preços
            </h2>
            <p className="text-sm text-muted-foreground">O mesmo produto noutros estabelecimentos.</p>
          </div>
        </div>
        {similar.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {similar.map((p) => (
              <ProductCard key={p.id} product={p} cheapest={cheapest?.id === p.id} />
            ))}
          </div>
        ) : (
          <div className="bg-panel rounded-3xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            Por enquanto, só este estabelecimento publicou este produto.
          </div>
        )}
      </section>

      {/* Vendor */}
      {vendor && (
        <section className="mt-12 grid gap-6 lg:grid-cols-[1fr_1fr]" aria-label="Estabelecimento">
          <div className="bg-panel rounded-3xl border border-border p-6">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-surface-raised text-highlight">
                {mediaUrl(vendor.image_url) ? (
                  <img src={mediaUrl(vendor.image_url)!} alt="" className="h-full w-full object-cover" />
                ) : (
                  <CategoryIcon category={vendor.category} className="h-6 w-6" />
                )}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-xl font-bold">{vendor.business_name}</p>
                <p className="truncate text-sm text-highlight">{businessTypeLabel(vendor.business_type) ?? "Estabelecimento"}</p>
              </div>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {[vendor.address, vendor.municipality, vendor.province].filter(Boolean).join(", ") || "Morada não indicada"}
            </p>
            <Button variant="glass" className="mt-5" asChild>
              <Link to="/empresa/$id" params={{ id: vendor.id }}>
                <Store /> Ver estabelecimento
              </Link>
            </Button>
          </div>
          <div className="min-h-[260px] overflow-hidden rounded-3xl border border-border">
            {hasCoords(vendor) ? (
              <MapView
                className="h-full min-h-[260px] w-full"
                center={[vendor.latitude, vendor.longitude]}
                zoom={15}
                markers={[{ id: vendor.id, lat: vendor.latitude, lng: vendor.longitude, title: vendor.business_name, subtitle: vendor.address, category: vendor.category }]}
                selectedId={vendor.id}
              />
            ) : (
              <div className="grid-lines grid h-full min-h-[260px] place-items-center bg-surface p-8 text-center text-sm text-muted-foreground">
                Localização no mapa ainda não indicada pela empresa.
              </div>
            )}
          </div>
        </section>
      )}

      {moreFromVendor.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 font-display text-2xl font-bold">Mais produtos de {vendor?.business_name ?? "esta empresa"}</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {moreFromVendor.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
      {vendor && (
        <FullscreenMap open={routeOpen} onClose={() => setRouteOpen(false)} vendors={[vendor]} initialSelectedId={vendor.id} startRoute />
      )}
    </div>
  );
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-background p-3.5">
      <span className="mt-0.5 text-highlight">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="break-words text-sm font-medium text-foreground [overflow-wrap:anywhere]">{value}</dd>
      </div>
    </div>
  );
}
