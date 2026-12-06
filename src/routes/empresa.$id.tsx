import { useState, type ReactNode } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock3, MapPin, MessageCircle, Navigation, Package, Phone, ShieldCheck } from "lucide-react";
import { vendorQuery } from "@/lib/queries";
import { atmCashStatusLabel, formatDate, formatDateTime, hasCoords, mediaUrl, whatsappUrl, businessTypeLabel } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { MapView } from "@/components/map/MapView";
import { FullscreenMap } from "@/components/map/FullscreenMap";
import { ProductCard } from "@/components/catalog/ProductCard";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { EmptyState } from "@/components/catalog/SectionHeading";
import { Button } from "@/components/ui/button";
import { BackLink } from "@/components/site/BackLink";
import { ShareButton } from "@/components/site/ShareButton";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/empresa/$id")({
  loader: async ({ context, params }) => {
    if (!/^[0-9a-f-]{36}$/i.test(params.id)) throw notFound();
    const data = await context.queryClient.ensureQueryData(vendorQuery(params.id));
    if (!data) throw notFound();
    return { name: data.vendor.business_name, municipality: data.vendor.municipality, category: data.vendor.category };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.name ?? "Empresa"} | Locapp` },
      {
        name: "description",
        content: `${businessProfile(loaderData?.category).canPublishItems ? "Produtos, preços e localização" : "Informação institucional e localização"} de ${loaderData?.name ?? "esta empresa"}${loaderData?.municipality ? ` em ${loaderData.municipality}` : ""}, na Locapp.`,
      },
      { property: "og:title", content: `${loaderData?.name ?? "Empresa"} — Locapp` },
      { property: "og:description", content: businessProfile(loaderData?.category).canPublishItems ? "Consulte os produtos publicados, preços e localização no mapa." : "Consulte a informação institucional, os contactos e a localização no mapa." },
    ],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24">
      <EmptyState title="Empresa não encontrada">
        Esta empresa não existe ou foi removida.{" "}
        <Link to="/farmacias" className="text-highlight">
          Ver farmácias
        </Link>
      </EmptyState>
    </div>
  ),
  component: CompanyPage,
});

function CompanyPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(vendorQuery(id));
  const [routeOpen, setRouteOpen] = useState(false);
  if (!data) return null;
  const { vendor, products } = data;
  const profile = businessProfile(vendor.category);
  const img = mediaUrl(vendor.image_url);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <BackLink />

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="bg-panel shadow-card min-w-0 rounded-3xl border border-border p-5 sm:p-8">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-3xl border border-border bg-surface-raised text-highlight">
              {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <CategoryIcon category={vendor.category} className="h-7 w-7 sm:h-9 sm:w-9" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-1.5">
                {vendor.is_demo && <Badge variant="demo">Demonstração</Badge>}
                {vendor.verification_status === "verified" && (
                  <Badge variant="success">
                    <ShieldCheck className="h-3 w-3" /> Verificada
                  </Badge>
                )}
                {vendor.open_24h && (
                  <Badge variant="success">
                    <Clock3 className="h-3 w-3" /> Aberta 24/24
                  </Badge>
                )}
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-4xl">{vendor.business_name}</h1>
              {vendor.business_type && <p className="mt-1 text-sm text-highlight sm:text-base">{businessTypeLabel(vendor.business_type)}</p>}
            </div>
          </div>
          {vendor.description && <p className="mt-6 max-w-2xl text-foreground/80">{vendor.description}</p>}
          {profile.key === "atm" && (
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background p-3.5">
              <Badge variant={vendor.atm_cash_status === "has_money" ? "success" : vendor.atm_cash_status === "no_money" ? "soon" : "outline"}>
                {atmCashStatusLabel(vendor.atm_cash_status)}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {vendor.atm_cash_checked_at ? `Última confirmação: ${formatDateTime(vendor.atm_cash_checked_at)}` : "Ainda não foi confirmada a disponibilidade."}
              </span>
            </div>
          )}
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            <Info icon={<MapPin className="h-4 w-4" />} label="Morada" value={[vendor.address, vendor.municipality, vendor.province].filter(Boolean).join(", ") || "Não indicada"} />
            {profile.canPublishItems && <Info icon={<Package className="h-4 w-4" />} label="Produtos publicados" value={String(products.length)} />}
            {vendor.phone && <Info icon={<Phone className="h-4 w-4" />} label="Telefone" value={vendor.phone} />}
            {formatDate(vendor.updated_at) && <Info icon={<Clock3 className="h-4 w-4" />} label="Perfil atualizado" value={formatDate(vendor.updated_at)!} />}
          </dl>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {vendor.phone && (
              <Button variant="hero" asChild>
                <a href={`tel:${vendor.phone}`}>
                  <Phone /> Ligar
                </a>
              </Button>
            )}
            {vendor.whatsapp && (
              <Button variant="glass" asChild>
                <a href={whatsappUrl(vendor.whatsapp, `Olá! Encontrei ${vendor.business_name} na Locapp.`)} target="_blank" rel="noreferrer">
                  <MessageCircle /> WhatsApp
                </a>
              </Button>
            )}
            {hasCoords(vendor) && (
              <Button variant="glass" asChild>
                <button type="button" onClick={() => setRouteOpen(true)}>
                  <Navigation /> Rota
                </button>
              </Button>
            )}
            <ShareButton title={vendor.business_name} text={`${vendor.business_name} na Locapp`} className="last:odd:col-span-2" />
          </div>
        </div>
        <div className="min-h-[260px] overflow-hidden rounded-3xl border border-border sm:min-h-[320px]">
          {hasCoords(vendor) ? (
            <MapView
              className="h-full min-h-[260px] w-full sm:min-h-[320px]"
              center={[vendor.latitude, vendor.longitude]}
              zoom={15}
              markers={[{ id: vendor.id, lat: vendor.latitude, lng: vendor.longitude, title: vendor.business_name, subtitle: vendor.address, category: profile.key, atmCashStatus: vendor.atm_cash_status, atmCashCheckedAt: vendor.atm_cash_checked_at }]}
              selectedId={vendor.id}
            />
          ) : (
            <div className="grid-lines grid h-full place-items-center bg-surface p-8 text-center text-sm text-muted-foreground">
              Localização no mapa ainda não indicada pela empresa.
            </div>
          )}
        </div>
      </section>

      {profile.canPublishItems && <section className="mt-12">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="font-display text-xl font-bold sm:text-2xl">Produtos publicados</h2>
          <span className="text-sm text-muted-foreground">{products.length} itens</span>
        </div>
        {products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <EmptyState icon={<Package className="h-6 w-6" />} title="Esta empresa ainda não publicou produtos" />
        )}
        <p className="mt-6 text-sm text-muted-foreground">Confirme sempre o preço e a disponibilidade diretamente com a empresa.</p>
      </section>}
      <FullscreenMap open={routeOpen} onClose={() => setRouteOpen(false)} vendors={[vendor]} initialSelectedId={vendor.id} startRoute />
    </div>
  );
}

function Info({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-background p-3.5">
      <span className="mt-0.5 text-highlight">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="text-sm font-medium text-foreground">{value}</dd>
      </div>
    </div>
  );
}
