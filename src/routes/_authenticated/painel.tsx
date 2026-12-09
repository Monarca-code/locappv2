import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Boxes,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutDashboard,
  Loader2,
  LogOut,
  Package,
  MapPin,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { createAccessToken, signOut as appwriteSignOut } from "@/lib/appwrite-auth";
import { deleteProduct, getMyProducts, setProductStatus, updateAtmCashStatus } from "@/lib/locapp-data.functions";
import { atmCashStatusLabel, categoryInfo, formatDate, formatDateTime, formatPrice, type ProductRow } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { useSignedUrls } from "@/lib/media";
import { useMyVendors } from "@/hooks/use-my-vendors";
import { CategoryIcon, ProductIcon } from "@/components/catalog/CategoryIcon";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VendorForm } from "@/components/painel/VendorForm";
import { ProductForm } from "@/components/painel/ProductForm";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/painel")({
  validateSearch: (search: Record<string, unknown>) => ({ publicar: search.publicar === true || search.publicar === "true", secao: search.secao === "produtos" || search.secao === "stock" || search.secao === "perfil" ? search.secao : "dashboard" }),
  head: () => ({
    meta: [
      { title: "Painel da empresa | Locapp" },
      { name: "description", content: "Gerir o perfil da empresa, produtos, preços e stock na Locapp." },
      { property: "og:title", content: "Painel da empresa — Locapp" },
      { property: "og:description", content: "Área reservada para empresas registadas na Locapp." },
    ],
  }),
  component: Dashboard,
});

type View = "dashboard" | "produtos" | "stock" | "perfil" | "novo";

function Dashboard() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [view, setView] = useState<View>(search.publicar ? "produtos" : search.secao);
  const [showProductForm, setShowProductForm] = useState(search.publicar);
  const [editingProfile, setEditingProfile] = useState(false);
  useEffect(() => {
    if (search.publicar) {
      setView("produtos");
      setShowProductForm(true);
    } else {
      setView(search.secao);
      setShowProductForm(false);
      setEditingProfile(false);
    }
  }, [search.publicar, search.secao]);
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [toDelete, setToDelete] = useState<ProductRow | null>(null);
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const storageKey = `locapp:vendor:${user.id}`;

  const vendorQ = useMyVendors(user.id);
  const vendors = vendorQ.data ?? [];
  const vendor = vendors.find((v) => v.id === selectedId) ?? vendors[0] ?? null;
  const profile = businessProfile(vendor?.category);
  const vendorImg = useSignedUrls(vendor?.image_url ? [vendor.image_url] : []);
  const vendorImgUrl = vendor?.image_url ? vendorImg.data?.[vendor.image_url] : null;

  // Remember which establishment the owner was managing on this device.
  useEffect(() => {
    const saved = window.localStorage.getItem(storageKey);
    if (saved) setSelectedId(saved);
  }, [storageKey]);

  function selectVendor(id: string) {
    setSelectedId(id);
    setEditing(null);
    setTerm("");
    setView("dashboard");
    window.localStorage.setItem(storageKey, id);
  }

  const productsQ = useQuery({
    queryKey: ["my-products", vendor?.id],
    enabled: !!vendor && profile.canPublishItems,
    queryFn: async () => {
      const jwt = await createAccessToken();
      return await getMyProducts({ data: { jwt, vendorId: vendor!.id } }) as ProductRow[];
    },
  });
  const products = productsQ.data ?? [];
  const thumbs = useSignedUrls(products.map((p) => p.image_urls?.[0] ?? "").filter(Boolean));

  const filtered = useMemo(() => {
    const t = term.toLocaleLowerCase("pt");
    return products.filter(
      (p) =>
        `${p.name} ${p.category ?? ""}`.toLocaleLowerCase("pt").includes(t) &&
        (filter === "all" || (filter === "published" ? p.status === "published" : p.status !== "published")),
    );
  }, [products, term, filter]);

  const toggle = useMutation({
    mutationFn: async (p: ProductRow) => {
      const jwt = await createAccessToken();
      await setProductStatus({ data: { jwt, productId: p.id, status: p.status === "published" ? "draft" : "published" } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Estado atualizado");
    },
    onError: () => toast.error("Não foi possível atualizar."),
  });

  const remove = useMutation({
    mutationFn: async (p: ProductRow) => {
      const jwt = await createAccessToken();
      await deleteProduct({ data: { jwt, productId: p.id } });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      toast.success("Produto eliminado");
    },
    onError: () => toast.error("Não foi possível eliminar."),
  });

  const updateAtmStatus = useMutation({
    mutationFn: async (status: "has_money" | "no_money") => {
      const jwt = await createAccessToken();
      return await updateAtmCashStatus({ data: { jwt, vendorId: vendor!.id, status } });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["my-vendors"] });
      await qc.invalidateQueries({ queryKey: ["vendors"] });
      await qc.invalidateQueries({ queryKey: ["vendor", vendor?.id] });
      toast.success("Estado do Multicaixa atualizado");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o estado."),
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await appwriteSignOut();
    navigate({ to: "/auth", replace: true });
  }

  if (vendorQ.isLoading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-8 w-8 animate-spin text-highlight" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <p className="eyebrow">Bem-vindo à Locapp</p>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-4xl">Registe o seu estabelecimento</h1>
        <p className="mt-2 text-muted-foreground">Estes dados aparecem no perfil público, no mapa e em tudo o que publicar.</p>
        <div className="bg-panel shadow-card mt-8 rounded-3xl border border-border p-4 sm:p-8">
          <VendorForm userId={user.id} vendor={null} onSaved={selectVendor} />
        </div>
        <button type="button" onClick={signOut} className="mt-6 text-sm text-muted-foreground hover:text-foreground">
          Sair da conta
        </button>
      </div>
    );
  }

  const published = products.filter((p) => p.status === "published").length;
  const stockTotal = products.reduce((s, p) => s + (p.stock_quantity ?? 0), 0);

  const NAV: { key: View; label: string; icon: typeof LayoutDashboard }[] = [
    { key: "dashboard", label: "Painel", icon: LayoutDashboard },
    ...(profile.canPublishItems ? [{ key: "produtos" as const, label: profile.itemsNav, icon: Package }] : []),
    ...(profile.canPublishItems && profile.stockLabel ? [{ key: "stock" as const, label: "Stock", icon: Boxes }] : []),
    { key: "perfil", label: "Perfil do estabelecimento", icon: Settings },
  ];
  const title = view === "novo" ? "Novo estabelecimento" : NAV.find((n) => n.key === view)?.label;

  const list = (
    <div className="space-y-2.5">
      {filtered.length ? (
        filtered.map((p) => {
          const thumb = p.image_urls?.[0] ? thumbs.data?.[p.image_urls[0]] : null;
          return (
            <article key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-background p-3">
              <div className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-raised text-type">
                {thumb ? <img src={thumb} alt="" className="h-full w-full object-cover" /> : <ProductIcon category={p.category} className="h-5 w-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[p.category, profile.stockLabel ? `${p.stock_quantity ?? 0} un.` : p.detail, formatDate(p.updated_at)].filter(Boolean).join(" · ")}
                </p>
                <p className="text-sm font-semibold text-foreground">{formatPrice(p.price, p.currency)}</p>
              </div>
              <Badge variant={p.status === "published" ? "success" : "soon"} className="hidden sm:inline-flex">
                {p.status === "published" ? "Publicado" : "Rascunho"}
              </Badge>
              <div className="flex shrink-0 gap-1">
                <IconAction label="Editar" onClick={() => { setEditing(p); setView("produtos"); setShowProductForm(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                  <Pencil className="h-4 w-4" />
                </IconAction>
                <IconAction label={p.status === "published" ? "Pausar" : "Publicar"} onClick={() => toggle.mutate(p)}>
                  {p.status === "published" ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </IconAction>
                <IconAction label="Eliminar" danger onClick={() => setToDelete(p)}>
                  <Trash2 className="h-4 w-4" />
                </IconAction>
              </div>
            </article>
          );
        })
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {products.length ? "Nada corresponde à pesquisa." : `Ainda não publicou nenhum ${profile.item}. Use o formulário para começar.`}
        </div>
      )}
    </div>
  );

  const info = categoryInfo(vendor.category);

  return (
    <div data-business={info.key} className="mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="bg-panel hidden h-fit min-w-0 rounded-3xl border border-border p-3 sm:p-4 lg:sticky lg:top-24 lg:block">
        {vendors.length > 1 ? (
          <div className="pb-3">
            <p className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">Estabelecimento</p>
            <Select value={vendor.id} onValueChange={selectVendor}>
              <SelectTrigger aria-label="Escolher estabelecimento" className="h-auto min-h-11 w-full py-2 text-left">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {vendors.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.business_name} · {categoryInfo(v.category).singular}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <div className="flex min-w-0 items-center gap-3 border-b border-border pb-3 sm:pb-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-type text-primary-foreground">
            {vendorImgUrl ? <img src={vendorImgUrl} alt="" className="h-full w-full object-cover" /> : <CategoryIcon category={info.key} className="h-5 w-5" />}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display font-semibold">{vendor.business_name}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <nav className="scrollbar-none -mx-1 mt-2 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:mt-3 lg:flex-col lg:overflow-visible lg:px-0" aria-label="Secções do painel">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setView(key)}
              aria-current={view === key ? "page" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                view === key ? "bg-type text-primary-foreground" : "text-muted-foreground hover:bg-surface-raised hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" /> {label}
            </button>
          ))}
        </nav>
        <div className="mt-2 grid grid-cols-2 gap-1 border-t border-border pt-2 lg:mt-3 lg:grid-cols-1 lg:pt-3">
          <button type="button" onClick={() => setView("novo")} className="col-span-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-primary hover:bg-surface-raised lg:col-span-1">
            <Plus className="h-4 w-4 shrink-0" /> Adicionar estabelecimento
          </button>
          <Link to="/empresa/$id" params={{ id: vendor.id }} className="flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:text-foreground">
            <ExternalLink className="h-4 w-4 shrink-0" /> <span className="truncate">Perfil público</span>
          </Link>
          <button type="button" onClick={signOut} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-muted-foreground hover:text-destructive">
            <LogOut className="h-4 w-4 shrink-0" /> Sair
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <details className="mb-4 rounded-2xl border border-border bg-panel p-3 lg:hidden">
          <summary className="cursor-pointer list-none text-sm font-semibold">Gestão do estabelecimento · {title ?? "Painel"}</summary>
          <nav className="mt-3 grid grid-cols-2 gap-2" aria-label="Gestão do estabelecimento">
            {NAV.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" onClick={() => setView(key)} className={cn("flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm", view === key ? "bg-type text-primary-foreground" : "bg-background text-muted-foreground")}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
            <button type="button" onClick={() => setView("novo")} className="flex items-center gap-2 rounded-xl bg-background px-3 py-2.5 text-left text-sm text-primary"><Plus className="h-4 w-4"/> Adicionar estabelecimento</button>
          </nav>
        </details>
        {(view === "dashboard" || view === "perfil") && (
          <section className="mb-5 overflow-hidden rounded-3xl border border-border bg-card sm:mb-6">
            <div className="h-2 bg-type" />
            <div className="flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-6">
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-surface text-type">
                  {vendorImgUrl ? <img src={vendorImgUrl} alt={vendor.business_name} className="h-full w-full object-cover" /> : <CategoryIcon category={info.key} className="h-7 w-7" />}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-type">Painel · {info.singular}</p>
                  <h1 className="truncate font-display text-xl font-extrabold sm:text-2xl">{vendor.business_name}</h1>
                  {vendor.municipality && (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5 shrink-0" /> {[vendor.address, vendor.municipality].filter(Boolean).join(" — ")}
                    </p>
                  )}
                </div>
              </div>
              <Badge variant={vendor.verification_status === "verified" ? "success" : "soon"} className="w-fit shrink-0">
                {vendor.verification_status === "verified" ? "Verificado" : "Verificação pendente"}
              </Badge>
            </div>
            <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground sm:px-6">{profile.intro}</p>
          </section>
        )}

        <h2 className="mb-4 font-display text-lg font-bold sm:text-xl">{title}</h2>

        {view === "novo" && (
          <section className="bg-panel rounded-3xl border border-border p-4 sm:p-8">
            <p className="mb-5 text-sm text-muted-foreground">Cada estabelecimento tem o seu próprio painel, perfil público e catálogo.</p>
            <VendorForm userId={user.id} vendor={null} onSaved={selectVendor} />
          </section>
        )}

        {view === "dashboard" && !profile.canPublishItems && (
          <section className="bg-panel rounded-3xl border border-border p-5 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-type text-primary-foreground">
                <MapPin className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-lg font-semibold">{info.key === "atm" ? "Multicaixa no mapa" : "Perfil institucional"}</h3>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  {info.key === "atm"
                    ? "O Multicaixa é apresentado pela localização e informação do perfil, sem catálogo de produtos ou serviços."
                    : "Hospitais e clínicas são apresentados pela informação institucional, localização e contactos, sem catálogo de produtos ou serviços."}
                </p>
                {info.key === "atm" && (
                  <div className="mt-4 rounded-2xl border border-border bg-background p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={vendor.atm_cash_status === "has_money" ? "success" : vendor.atm_cash_status === "no_money" ? "soon" : "outline"}>
                        {atmCashStatusLabel(vendor.atm_cash_status)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {vendor.atm_cash_checked_at ? `Confirmado em ${formatDateTime(vendor.atm_cash_checked_at)}` : "Ainda sem confirmação"}
                      </span>
                    </div>
                    <p className="mt-3 text-sm font-medium">Atualize a disponibilidade de dinheiro:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button type="button" variant="hero" size="sm" disabled={updateAtmStatus.isPending} onClick={() => updateAtmStatus.mutate("has_money")}>
                        Tem dinheiro
                      </Button>
                      <Button type="button" variant="glass" size="sm" disabled={updateAtmStatus.isPending} onClick={() => updateAtmStatus.mutate("no_money")}>
                        Sem dinheiro
                      </Button>
                    </div>
                  </div>
                )}
                <Button type="button" variant="glass" className="mt-4" onClick={() => setView("perfil")}>
                  <Settings /> {info.key === "atm" ? "Atualizar localização e contactos" : "Editar perfil institucional"}
                </Button>
              </div>
            </div>
          </section>
        )}

        {view === "dashboard" && profile.canPublishItems && (
          <>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <StatCard label="Total" value={products.length} />
              <StatCard label="Publicados" value={published} />
              <StatCard label="Rascunhos" value={products.length - published} />
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setView("perfil")}><Settings className="mr-2 h-4 w-4"/> Editar perfil da empresa</Button>
              <Button variant="outline" onClick={() => setView("produtos")}><Package className="mr-2 h-4 w-4"/> Gestão de produtos</Button>
              {profile.stockLabel && <Button variant="outline" onClick={() => setView("stock")}><Boxes className="mr-2 h-4 w-4"/> Gestão de stock</Button>}
            </div>
          </>
        )}

        {view === "produtos" && (
          <section className="bg-panel rounded-3xl border border-border p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Edite, publique, pause ou elimine os produtos existentes.</p>
              <Button onClick={() => { setEditing(null); setShowProductForm((v) => !v); }}>
                <Plus className="mr-2 h-4 w-4"/> {showProductForm ? "Fechar formulário" : "Publicar novo produto"}
              </Button>
            </div>
            {showProductForm && (
              <div className="mb-6 rounded-2xl border border-border bg-background p-4 sm:p-5">
                <h3 className="mb-4 font-display text-lg font-semibold">{editing ? "Editar produto" : "Novo produto"}</h3>
                <ProductForm userId={user.id} vendor={vendor} editing={editing} onDone={() => { setEditing(null); setShowProductForm(false); }} />
              </div>
            )}
            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-input bg-background px-3">
                <Search className="h-4 w-4 text-muted-foreground" />
                <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Pesquisar…" className="h-11 w-full bg-transparent text-sm focus:outline-none" />
              </div>
              <div className="grid grid-cols-3 rounded-xl border border-border bg-background p-1 sm:flex">
                {(
                  [
                    ["all", "Todos"],
                    ["published", "Publicados"],
                    ["draft", "Rascunhos"],
                  ] as const
                ).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => setFilter(k)} className={cn("rounded-lg px-3 py-1.5 text-sm", filter === k ? "bg-type text-primary-foreground" : "text-muted-foreground")}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {list}
          </section>
        )}

        {view === "stock" && (
          <section className="bg-panel rounded-3xl border border-border p-4 sm:p-6">
            <p className="mb-4 text-sm text-muted-foreground">Quantidades registadas nos seus produtos. Total: {stockTotal} un.</p>
            <div className="divide-y divide-border">
              {products.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category}</p>
                  </div>
                  <span className={cn("font-display text-lg font-bold", (p.stock_quantity ?? 0) === 0 ? "text-destructive" : (p.stock_quantity ?? 0) < 5 ? "text-warning" : "text-foreground")}>
                    {p.stock_quantity ?? 0}
                  </span>
                </div>
              ))}
              {!products.length && <p className="py-6 text-center text-sm text-muted-foreground">Sem registos de stock.</p>}
            </div>
          </section>
        )}

        {view === "perfil" && (
          <section className="bg-panel rounded-3xl border border-border p-4 sm:p-8">
            {!editingProfile ? (
              <>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div><h3 className="font-display text-lg font-semibold">Dados do estabelecimento</h3><p className="mt-1 text-sm text-muted-foreground">Informações atualmente apresentadas no perfil público da Locapp.</p></div>
                  <Button type="button" onClick={() => setEditingProfile(true)}><Pencil className="mr-2 h-4 w-4" /> Editar perfil</Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {([ ["Nome", vendor.business_name], ["Categoria", info.singular], ["Tipo de negócio", vendor.business_type], ["Descrição", vendor.description], ["Telefone", vendor.phone], ["WhatsApp", vendor.whatsapp], ["Endereço", vendor.address], ["Município", vendor.municipality], ["Província", vendor.province], ["Funcionamento", vendor.open_24h ? "Aberto 24 horas" : "Horário normal"], ["Verificação", vendor.verification_status === "verified" ? "Verificado" : "Verificação pendente"], ["Localização", vendor.latitude != null && vendor.longitude != null ? `${vendor.latitude}, ${vendor.longitude}` : "Não definida"] ] as const).map(([label, value]) => (
                    <div key={label} className="min-w-0 rounded-xl border border-border bg-background p-3"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-medium">{value || "Não informado"}</p></div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="mb-5 flex items-center justify-between gap-3"><h3 className="font-display text-lg font-semibold">Editar perfil do estabelecimento</h3><Button type="button" variant="ghost" onClick={() => setEditingProfile(false)}>Cancelar</Button></div>
                <VendorForm key={vendor.id} userId={user.id} vendor={vendor} onSaved={() => { setEditingProfile(false); vendorQ.refetch(); }} />
              </>
            )}
          </section>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent className="rounded-3xl border-border bg-popover">
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar produto?</AlertDialogTitle>
            <AlertDialogDescription>“{toDelete?.name}” será eliminado permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (toDelete) remove.mutate(toDelete);
                setToDelete(null);
              }}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-panel min-w-0 rounded-2xl border border-border p-3 sm:p-4">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-type sm:text-3xl">{value}</p>
    </div>
  );
}

function IconAction({ label, danger, children, onClick }: { label: string; danger?: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("grid h-9 w-9 place-items-center rounded-lg border border-border transition", danger ? "hover:border-destructive/60 hover:text-destructive" : "hover:border-type/60 hover:text-type")}
    >
      {children}
    </button>
  );
}
