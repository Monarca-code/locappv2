import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Crosshair, ImagePlus, Loader2, MapPin, Plus, Trash2 } from "lucide-react";
import { createAccessToken } from "@/lib/appwrite-auth";
import { saveVendor } from "@/lib/locapp-data.functions";
import { DEFAULT_MAP_CENTER, type VendorRow, CATEGORIES } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { uploadImage, useSignedUrls } from "@/lib/media";
import { MapView } from "@/components/map/MapView";
import { useGeolocation } from "@/hooks/use-geolocation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const TYPES = CATEGORIES.map((c) => ({ value: c.key, label: c.singular }));
const SOCIAL_NETWORKS = [{ value: "facebook", label: "Facebook" }, { value: "instagram", label: "Instagram" }, { value: "tiktok", label: "TikTok" }, { value: "youtube", label: "YouTube" }, { value: "linkedin", label: "LinkedIn" }] as const;

function normalizeSocialUrl(value: string): string {
  const input = value.trim();
  const candidate = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const parsed = new URL(candidate);
  if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname.includes(".")) {
    throw new Error("URL inválido");
  }
  parsed.protocol = "https:";
  return parsed.toString();
}

export function VendorForm({ userId, vendor, onSaved }: { userId: string; vendor: VendorRow | null; onSaved?: (id: string) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    business_name: vendor?.business_name ?? "",
    category: vendor?.category ?? "farmacia",
    business_type: vendor?.business_type ?? "",
    business_presence: vendor?.business_presence ?? "physical",
    website_url: vendor?.website_url ?? "",
    description: vendor?.description ?? "",
    phone: vendor?.phone ?? "",
    whatsapp: vendor?.whatsapp ?? "",
    address: vendor?.address ?? "",
    municipality: vendor?.municipality ?? "",
    province: vendor?.province ?? "",
    country_name: vendor?.country_name ?? "",
    currency_code: vendor?.currency_code ?? "",
    open_24h: vendor?.open_24h ?? false,
  });
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(vendor?.social_links ?? {});
  const [socialPlatform, setSocialPlatform] = useState<string>("instagram");
  const [socialUrl, setSocialUrl] = useState("");
  const [coords, setCoords] = useState<[number, number] | null>(
    vendor?.business_presence !== "virtual" && vendor?.latitude != null && vendor?.longitude != null ? [vendor.latitude, vendor.longitude] : null,
  );
  const [imagePath, setImagePath] = useState<string | null>(vendor?.image_url ?? null);
  const [galleryPaths, setGalleryPaths] = useState<string[]>(vendor?.gallery_urls ?? []);
  const [atmCount, setAtmCount] = useState(1);
  const [atmStatuses, setAtmStatuses] = useState<string[]>([vendor?.atm_cash_status ?? "unknown"]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const geo = useGeolocation();
  const signed = useSignedUrls([...(imagePath ? [imagePath] : []), ...galleryPaths]);
  const isAtm = form.category === "atm";
  const isVirtual = !isAtm && form.business_presence === "virtual";

  useEffect(() => {
    if (geo.position) setCoords(geo.position);
  }, [geo.position]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        business_name: form.business_name.trim(),
        business_type: form.business_type.trim() || form.category,
        business_presence: isVirtual ? "virtual" as const : "physical" as const,
        website_url: form.website_url.trim() || null,
        social_links: socialLinks,
        municipality: isVirtual ? "Online" : form.municipality.trim(),
        province: isVirtual ? "" : form.province.trim(),
        country_name: isVirtual ? "Global" : form.country_name.trim(),
        address: isVirtual ? "" : form.address.trim(),
        description: form.description.trim(),
        phone: form.phone.trim(),
        whatsapp: form.whatsapp.trim() || null,
        address: form.address.trim(),
        latitude: isVirtual ? 0 : coords?.[0] ?? null,
        longitude: isVirtual ? 0 : coords?.[1] ?? null,
        image_url: imagePath,
        gallery_urls: galleryPaths,
      };
      if (!isVirtual && (payload.latitude === null || payload.longitude === null)) throw new Error("Marque a localização do estabelecimento no mapa.");
      if (galleryPaths.length > 0 && galleryPaths.length < 3) throw new Error("Adicione pelo menos 3 fotografias do estabelecimento (máximo 5).");
      const jwt = await createAccessToken();
      const completePayload = { ...payload, latitude: payload.latitude, longitude: payload.longitude };
      if (isAtm && !vendor) {
        const createdIds = await Promise.all(Array.from({ length: atmCount }, (_, index) => saveVendor({ data: { jwt, vendorId: null, payload: { ...completePayload, business_name: payload.business_name + " — Caixa ATM " + (index + 1), atm_cash_status: atmStatuses[index] === "has_money" ? "has_money" as const : atmStatuses[index] === "no_money" ? "no_money" as const : null } } })));
        return createdIds[0] ?? "";
      }
      return await saveVendor({ data: { jwt, vendorId: vendor?.id ?? null, payload: { ...completePayload, atm_cash_status: isAtm ? (atmStatuses[0] === "has_money" ? "has_money" : atmStatuses[0] === "no_money" ? "no_money" : null) : null } } });
    },
    onSuccess: async (id) => {
      toast.success(vendor ? "Perfil atualizado" : businessProfile(form.category).canPublishItems ? "Estabelecimento registado! Já pode publicar." : "Estabelecimento registado e pronto para aparecer no mapa.");
      await qc.invalidateQueries({ queryKey: ["my-vendors"] });
      qc.invalidateQueries({ queryKey: ["vendors"] });
      onSaved?.(id);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível guardar o perfil. Verifique os campos."),
  });

  async function onFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      setImagePath(await uploadImage(userId, file, "empresa"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao carregar imagem");
    } finally {
      setUploading(false);
    }
  }

  async function onGalleryFiles(files?: FileList | null) {
    if (!files?.length) return;
    const incoming = Array.from(files);
    if (galleryPaths.length + incoming.length > 5) { toast.error("A galeria aceita no máximo 5 fotografias."); return; }
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of incoming) uploaded.push(await uploadImage(userId, file, "empresa"));
      setGalleryPaths((current) => [...current, ...uploaded].slice(0, 5));
      toast.success(`${uploaded.length} fotografia(s) adicionada(s).`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Erro ao carregar fotografias."); }
    finally { setUploading(false); if (galleryRef.current) galleryRef.current.value = ""; }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (form.business_name.trim().length < 2) {
      toast.error("Indique o nome comercial.");
      return;
    }
    save.mutate();
  }

  const preview = imagePath ? signed.data?.[imagePath] : null;

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        {!isAtm && <Field label="Presença da empresa" id="business-presence">
          <Select value={form.business_presence} onValueChange={(v) => { set("business_presence", v as "physical" | "virtual"); if (v === "physical") setCoords(null); }}>
            <SelectTrigger id="business-presence"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="physical">Empresa física</SelectItem>
              <SelectItem value="virtual">Empresa virtual (online)</SelectItem>
            </SelectContent>
          </Select>
        </Field>}
        {isVirtual && <Field label="Website externo (opcional)" id="website-url">
          <Input id="website-url" type="url" maxLength={1200} value={form.website_url} onChange={(e) => set("website_url", e.target.value)} placeholder="https://www.exemplo.com" />
          <p className="text-xs text-muted-foreground">A página e o catálogo da empresa no Locapp já funcionam como loja online.</p>
        </Field>}
        {!isAtm && <section className="space-y-3 rounded-xl border border-border bg-background p-4">
          <div><h3 className="text-sm font-semibold">Redes sociais <span className="font-normal text-muted-foreground">(opcional)</span></h3><p className="text-xs text-muted-foreground">Escolha uma rede social, introduza o respetivo link e adicione-a. Pode incluir várias redes.</p></div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto] sm:items-end">
            <Field label="Rede social" id="social-platform">
              <Select value={socialPlatform} onValueChange={setSocialPlatform}>
                <SelectTrigger id="social-platform"><SelectValue /></SelectTrigger>
                <SelectContent>{SOCIAL_NETWORKS.filter((network) => !socialLinks[network.value] || network.value === socialPlatform).map((network) => <SelectItem key={network.value} value={network.value}>{network.label}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="Link da rede social" id="social-url">
              <Input id="social-url" type="text" inputMode="url" maxLength={1200} value={socialUrl} onChange={(e) => setSocialUrl(e.target.value)} placeholder="https://..." />
            </Field>
            <Button type="button" size="sm" disabled={!socialUrl.trim()} onClick={() => {
              try {
                const normalizedUrl = normalizeSocialUrl(socialUrl);
                if (normalizedUrl.length > 1200) throw new Error("URL demasiado longo");
                setSocialLinks((current) => ({ ...current, [socialPlatform]: normalizedUrl }));
                setSocialUrl("");
                const next = SOCIAL_NETWORKS.find((network) => !socialLinks[network.value] && network.value !== socialPlatform);
                if (next) setSocialPlatform(next.value);
              } catch { toast.error("Introduza um link válido da rede social (ex.: https://youtube.com/@canal)."); }
            }}><Plus className="h-4 w-4" /> Adicionar</Button>
          </div>
          {Object.entries(socialLinks).map(([network, url]) => {
            const item = SOCIAL_NETWORKS.find((candidate) => candidate.value === network);
            if (!item) return null;
            return <div key={network} className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
              <span className="min-w-0 flex-1"><strong>{item.label}</strong><span className="ml-2 break-all text-muted-foreground">{url}</span></span>
              <Button type="button" variant="ghost" size="icon" aria-label={"Remover " + item.label} onClick={() => setSocialLinks((current) => { const next = { ...current }; delete next[network]; return next; })}><Trash2 className="h-4 w-4" /></Button>
            </div>;
          })}
        </section>}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-primary/50 bg-surface text-primary transition-colors hover:bg-surface-raised"
            aria-label="Carregar logótipo"
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6" />}
          </button>
          <div className="text-sm">
            <p className="font-semibold">Logótipo ou fotografia</p>
            <p className="text-muted-foreground">Da galeria ou câmara. Máx. 5 MB.</p>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        {vendor && <section className="space-y-3 rounded-2xl border border-border bg-background p-4">
          <div><h3 className="font-semibold">Fotografias do estabelecimento</h3><p className="text-xs text-muted-foreground">Adicione entre 3 e 5 fotografias do espaço, interior ou exterior.</p></div>
          <input ref={galleryRef} type="file" accept="image/*" multiple hidden onChange={(e) => onGalleryFiles(e.target.files)} />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{galleryPaths.map((path) => <div key={path} className="relative aspect-square overflow-hidden rounded-xl border border-border">
            <img src={signed.data?.[path] ?? ""} alt="Fotografia do estabelecimento" className="h-full w-full object-cover" />
            <button type="button" aria-label="Remover fotografia" onClick={() => setGalleryPaths((items) => items.filter((item) => item !== path))} className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white">×</button>
          </div>)}
          {galleryPaths.length < 5 && <button type="button" onClick={() => galleryRef.current?.click()} className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-primary/50 text-xs text-primary"><ImagePlus className="h-5 w-5"/>Adicionar</button>}</div>
          <p className="text-xs text-muted-foreground">{galleryPaths.length}/5 fotografias selecionadas</p>
        </section>}
        <Field label={isAtm ? "Nome do local *" : "Nome comercial *"} id="bn">
          <Input id="bn" required maxLength={160} value={form.business_name} onChange={(e) => set("business_name", e.target.value)} placeholder={isAtm ? "Ex.: ATM Angomart — Zango 3, 1.ª Paragem" : "Ex.: Farmácia Central"} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de negócio" id="cat">
            <Select value={form.category} onValueChange={(v) => set("category", v)}>
              <SelectTrigger id="cat">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {!isAtm && <Field label="Especialidade" id="bt">
            <Input id="bt" maxLength={120} value={form.business_type} onChange={(e) => set("business_type", e.target.value)} placeholder="Ex.: Farmácia comunitária" />
          </Field>}
        </div>
        {isAtm && (
          <section className="space-y-3 rounded-xl border border-border bg-background p-4">
            {!vendor && <Field label="Quantidade de caixas ATM nesta localização" id="atm-count">
              <Input id="atm-count" type="number" min={1} max={30} value={String(atmCount)} onChange={(e) => {
                const next = Math.max(1, Math.min(30, Number(e.target.value) || 1));
                setAtmCount(next);
                setAtmStatuses((current) => Array.from({ length: next }, (_, index) => current[index] ?? "unknown"));
              }} />
            </Field>}
            <div className="space-y-2">
              <p className="text-sm font-semibold">Estado individual de cada caixa</p>
              {Array.from({ length: vendor ? 1 : atmCount }, (_, index) => (
                <Field key={index} label={"Caixa ATM " + (index + 1)} id={"atm-status-" + index}>
                  <Select value={atmStatuses[index] ?? "unknown"} onValueChange={(value) => setAtmStatuses((current) => current.map((status, i) => i === index ? value : status))}>
                    <SelectTrigger id={"atm-status-" + index}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="has_money">Tem dinheiro</SelectItem>
                      <SelectItem value="no_money">Sem dinheiro</SelectItem>
                      <SelectItem value="unknown">Sem confirmação</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Cada caixa será registada individualmente para permitir actualizar o seu estado sem afectar as restantes.</p>
          </section>
        )}
        {!isAtm && <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Telefone" id="ph">
            <Input id="ph" type="tel" maxLength={50} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+ código internacional e número" />
          </Field>
          <Field label="WhatsApp" id="wa">
            <Input id="wa" type="tel" maxLength={50} value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="+ código internacional e número" />
          </Field>
        </div>}
        {!isAtm && <Field label="Descrição" id="ds">
          <Textarea id="ds" rows={3} maxLength={1000} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="O que oferece, horários, serviços…" />
        </Field>}
        {!isAtm && <label className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium">
          Aberto 24 horas
          <Switch checked={form.open_24h} onCheckedChange={(v) => set("open_24h", v)} />
        </label>}
      </div>

      <div className="space-y-4">
        {!isVirtual && <>
          <Field label="Morada" id="ad">
            <Input id="ad" maxLength={200} value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="Rua, número, bairro" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cidade / localidade *" id="mu">
              <Input id="mu" required maxLength={120} value={form.municipality} onChange={(e) => set("municipality", e.target.value)} placeholder="Cidade, vila ou localidade" />
            </Field>
            <Field label="Região / estado / província" id="pr">
              <Input id="pr" maxLength={120} value={form.province} onChange={(e) => set("province", e.target.value)} placeholder="Região administrativa" />
            </Field>
          </div>
          <Field label="País *" id="country-name">
            <Input id="country-name" required maxLength={120} value={form.country_name} onChange={(e) => set("country_name", e.target.value)} placeholder="Nome do país" />
          </Field>
        </>}
        <Field label="Moeda *" id="currency-code">
          <Select value={form.currency_code} onValueChange={(value) => set("currency_code", value)}>
            <SelectTrigger id="currency-code"><SelectValue placeholder="Selecionar moeda" /></SelectTrigger>
            <SelectContent>
              {[
                ["AOA", "Kwanza (AOA)"], ["USD", "Dólar americano (USD)"], ["EUR", "Euro (EUR)"],
                ["BRL", "Real brasileiro (BRL)"], ["GBP", "Libra esterlina (GBP)"], ["ZAR", "Rand sul-africano (ZAR)"],
                ["CVE", "Escudo cabo-verdiano (CVE)"], ["MZN", "Metical moçambicano (MZN)"], ["XOF", "Franco CFA BCEAO (XOF)"],
                ["XAF", "Franco CFA BEAC (XAF)"], ["NGN", "Naira nigeriana (NGN)"], ["CDF", "Franco congolês (CDF)"],
                ["JPY", "Iene japonês (JPY)"], ["CNY", "Yuan chinês (CNY)"], ["INR", "Rupia indiana (INR)"],
                ["CAD", "Dólar canadiano (CAD)"], ["AUD", "Dólar australiano (AUD)"], ["CHF", "Franco suíço (CHF)"],
              ].map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        {!isVirtual && <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label>Localização no mapa</Label>
            <Button type="button" variant="ghost" size="sm" onClick={geo.locate} disabled={geo.status === "loading"}>
              {geo.status === "loading" ? <Loader2 className="animate-spin" /> : <Crosshair />} Usar a minha localização
            </Button>
          </div>
          <div className="h-64 overflow-hidden rounded-2xl border border-border">
            <MapView
              className="h-full w-full"
              center={coords ?? DEFAULT_MAP_CENTER}
              zoom={coords ? 15 : 2}
              markers={coords ? [{ id: "me", lat: coords[0], lng: coords[1], title: form.business_name || "A sua empresa" }] : []}
              selectedId={coords ? "me" : null}
              onMapClick={(lat, lng) => setCoords([lat, lng])}
            />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-highlight" />
            {coords ? `${coords[0].toFixed(5)}, ${coords[1].toFixed(5)} — toque no mapa para ajustar` : "Toque no mapa para marcar o local da empresa."}
          </p>
          {geo.message && <p className="mt-1 text-xs text-warning">{geo.message}</p>}
        </div>}
        <Button type="submit" variant="hero" size="lg" className="w-full" disabled={save.isPending || uploading}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {vendor ? "Guardar perfil" : isAtm ? "Registar local ATM" : isVirtual ? "Registar empresa virtual" : "Registar empresa"}
        </Button>
      </div>
    </form>
  );
}

function Field({ label, id, children }: { label: string; id: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
