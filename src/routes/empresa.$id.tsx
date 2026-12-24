import { useState, type ReactNode } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Clock3, Facebook, Globe, Instagram, Linkedin, MapPin, MessageCircle, Music2, Navigation, Package, Phone, ShieldCheck, Star, Youtube } from "lucide-react";
import { vendorQuery } from "@/lib/queries";
import { listVendorRatings, saveVendorRating } from "@/lib/locapp-data.functions";
import { createAccessToken } from "@/lib/appwrite-auth";
import { useAuth } from "@/hooks/use-auth";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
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
import { useSignedUrls } from "@/lib/media";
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
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const gallerySigned = useSignedUrls(data?.vendor.gallery_urls ?? []);
  const ratings = useQuery({ queryKey: ["vendor-ratings", id], queryFn: () => listVendorRatings({ data: { vendorId: id } }) });
  const submitRating = useMutation({ mutationFn: async () => { if (!user) throw new Error("Entre na sua conta para avaliar."); const jwt = await createAccessToken(); return saveVendorRating({ data: { jwt, vendorId: id, rating, comment } }); }, onSuccess: () => { toast.success("Avaliação guardada."); setComment(""); qc.invalidateQueries({ queryKey: ["vendor-ratings", id] }); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível avaliar.") });
  if (!data) return null;
  const { vendor, products } = data;
  const profile = businessProfile(vendor.category);
  const gallery = vendor.gallery_urls ?? [];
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
                {vendor.business_presence === "virtual" && <Badge variant="outline"><Globe className="h-3 w-3" /> Online</Badge>}
                {vendor.owner_email_verified && <Badge variant="success"><ShieldCheck className="h-3 w-3" /> E-mail verificado</Badge>}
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
                {vendor.atm_cash_checked_at ? `Última confirmação: ${formatDateTime(vendor.atm_cash_checked_at, vendor.timezone)}` : "Ainda não foi confirmada a disponibilidade."}
              </span>
            </div>
          )}
          <dl className="mt-6 grid gap-3 sm:grid-cols-2">
            {vendor.business_presence !== "virtual" && <Info icon={<MapPin className="h-4 w-4" />} label="Morada" value={[vendor.address, vendor.municipality, vendor.province].filter(Boolean).join(", ") || "Não indicada"} />}
            {vendor.business_presence === "virtual" && vendor.website_url && <Info icon={<Globe className="h-4 w-4" />} label="Website / loja online" value={vendor.website_url} />}
            {profile.canPublishItems && <Info icon={<Package className="h-4 w-4" />} label="Produtos publicados" value={String(products.length)} />}
            {vendor.phone && <Info icon={<Phone className="h-4 w-4" />} label="Telefone" value={vendor.phone} />}
            {formatDate(vendor.updated_at) && <Info icon={<Clock3 className="h-4 w-4" />} label="Perfil atualizado" value={formatDate(vendor.updated_at)!} />}
          </dl>
          {([
            { label: "Facebook", href: vendor.facebook_url, icon: Facebook },
            { label: "Instagram", href: vendor.instagram_url, icon: Instagram },
            { label: "TikTok", href: vendor.tiktok_url, icon: Music2 },
            { label: "YouTube", href: vendor.youtube_url, icon: Youtube },
            { label: "LinkedIn", href: vendor.linkedin_url, icon: Linkedin },
          ] as const).some((item) => item.href) && <section className="mt-6"><h2 className="mb-3 text-sm font-semibold">Redes sociais</h2><div className="flex flex-wrap gap-2">{([
            { label: "Facebook", href: vendor.facebook_url, icon: Facebook },
            { label: "Instagram", href: vendor.instagram_url, icon: Instagram },
            { label: "TikTok", href: vendor.tiktok_url, icon: Music2 },
            { label: "YouTube", href: vendor.youtube_url, icon: Youtube },
            { label: "LinkedIn", href: vendor.linkedin_url, icon: Linkedin },
          ] as const).filter((item) => item.href).map(({ label, href, icon: Icon }) => <a key={label} href={href!} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm font-medium transition-colors hover:border-primary hover:text-primary"><Icon className="h-4 w-4" /><span>{label}</span></a>)}</div></section>}
          <div className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {vendor.phone && (
              <Button variant="hero" asChild>
                <a href={`tel:${vendor.phone}`}>
                  <Phone /> Ligar
                </a>
              </Button>
            )}
            {vendor.business_presence === "virtual" && vendor.website_url && <Button variant="hero" asChild><a href={vendor.website_url} target="_blank" rel="noreferrer"><Globe /> Visitar loja online</a></Button>}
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
          {vendor.business_presence === "virtual" ? (
            <div className="grid h-full min-h-[260px] place-items-center bg-surface p-8 text-center"><div><Globe className="mx-auto h-10 w-10 text-highlight" /><p className="mt-3 font-semibold">Empresa exclusivamente online</p><p className="mt-1 text-sm text-muted-foreground">Consulte os produtos, preços e informações desta empresa diretamente na sua loja dentro do Locapp. O website externo é opcional.</p></div></div>
          ) : hasCoords(vendor) ? (
            <MapView
              className="h-full min-h-[260px] w-full sm:min-h-[320px]"
              center={[vendor.latitude, vendor.longitude]}
              zoom={15}
              markers={[{ id: vendor.id, lat: vendor.latitude, lng: vendor.longitude, title: vendor.business_name, subtitle: vendor.address, category: profile.key, atmCashStatus: vendor.atm_cash_status, atmCashCheckedAt: vendor.atm_cash_checked_at, timezone: vendor.timezone }]}
              selectedId={vendor.id}
            />
          ) : (
            <div className="grid-lines grid h-full place-items-center bg-surface p-8 text-center text-sm text-muted-foreground">
              Localização no mapa ainda não indicada pela empresa.
            </div>
          )}
        </div>
      </section>

      {gallery.length > 0 && <section className="mt-8"><h2 className="mb-4 font-display text-xl font-bold">Fotografias do estabelecimento</h2><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">{gallery.map((path) => <img key={path} src={gallerySigned.data?.[path] ?? ""} alt={`Fotografia de ${vendor.business_name}`} className="aspect-[4/3] w-full rounded-2xl border border-border object-cover"/>)}</div></section>}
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
      <section className="mt-12 rounded-3xl border border-border bg-panel p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-xl font-bold">Avaliações</h2><p className="mt-1 text-sm text-muted-foreground">Opiniões de utilizadores registados.</p></div><div className="flex items-center gap-2"><Star className="h-5 w-5 fill-amber-400 text-amber-400"/><strong>{ratings.data?.average?.toFixed(1) ?? "—"}</strong><span className="text-sm text-muted-foreground">({ratings.data?.count ?? 0})</span></div></div>
        <div className="mt-5 rounded-2xl border border-border bg-background p-4"><p className="text-sm font-semibold">A sua avaliação</p><div className="my-3 flex gap-1" role="group" aria-label="Classificação de 1 a 5 estrelas">{[1,2,3,4,5].map((n) => <button key={n} type="button" aria-label={`${n} estrelas`} aria-pressed={rating===n} onClick={() => setRating(n)}><Star className={`h-7 w-7 ${n<=rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}/></button>)}</div><Textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Partilhe a sua experiência (opcional)" disabled={!user}/><div className="mt-3 flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">{user ? "A avaliação fica associada à sua conta." : "Inicie sessão para avaliar esta empresa."}</span><Button size="sm" disabled={!user || submitRating.isPending} onClick={() => submitRating.mutate()}>{submitRating.isPending ? "A guardar…" : "Enviar avaliação"}</Button></div></div>
        <div className="mt-4 space-y-3">{ratings.data?.ratings.map((item) => <article key={item.id} className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><div className="flex gap-0.5">{[1,2,3,4,5].map((n) => <Star key={n} className={`h-4 w-4 ${n<=item.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"}`}/>)}</div><time className="text-xs text-muted-foreground">{item.created_at ? new Date(item.created_at).toLocaleDateString(undefined) : ""}</time></div>{item.comment && <p className="mt-2 whitespace-pre-wrap text-sm">{item.comment}</p>}</article>)}</div>
      </section>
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
