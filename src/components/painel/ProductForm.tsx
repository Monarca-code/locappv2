import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Loader2, Plus, X } from "lucide-react";
import { createAccessToken } from "@/lib/appwrite-auth";
import { saveProduct } from "@/lib/locapp-data.functions";
import { type ProductRow, type VendorRow } from "@/lib/locapp";
import { businessProfile } from "@/lib/business-profiles";
import { uploadImage, useSignedUrls } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";

const empty = { name: "", category: "", price: "", currency: "", detail: "", stock: "1", description: "", brand: "", available: true, publish: true };

export function ProductForm({
  userId,
  vendor,
  editing,
  onDone,
}: {
  userId: string;
  vendor: VendorRow;
  editing: ProductRow | null;
  onDone: () => void;
}) {
  const qc = useQueryClient();
  const profile = businessProfile(vendor.category);
  const categories = profile.categories;
  const categoryGroups = profile.categoryGroups ?? [];
  const defaultCat = categoryGroups[0]?.items[0]?.value ?? categories[0] ?? "Outros";
  const resolveCategory = (value: string | null | undefined) => {
    if (!value) return defaultCat;
    const match = categoryGroups.flatMap((group) => group.items).find((item) => item.value === value || item.label === value);
    return match?.value ?? value;
  };
  const [f, setF] = useState({ ...empty, category: defaultCat, currency: vendor.currency_code ?? "" });
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const signed = useSignedUrls(images);

  useEffect(() => {
    if (editing) {
      setF({
        name: editing.name,
        category: resolveCategory(editing.category),
        price: editing.price != null ? String(editing.price) : "",
        currency: editing.currency || vendor.currency_code || "",
        detail: editing.detail ?? "",
        stock: editing.stock_quantity != null ? String(editing.stock_quantity) : "0",
        description: editing.description ?? "",
        brand: editing.brand ?? "",
        available: editing.available,
        publish: editing.status === "published",
      });
      setImages(editing.image_urls ?? []);
    } else {
      setF({ ...empty, category: defaultCat, currency: vendor.currency_code ?? "" });
      setImages([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id, vendor.id]);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const save = useMutation({
    mutationFn: async () => {
      const hasPrice = f.price.trim() !== "";
      const price = hasPrice ? Number(f.price) : null;
      const stock = Number(f.stock);
      if (!f.name.trim()) throw new Error(`Indique o nome do ${profile.item}.`);
      const establishmentCurrency = (vendor.currency_code ?? "").trim().toUpperCase();
      if (!/^[A-Z]{3}$/.test(establishmentCurrency)) throw new Error("Defina primeiro a moeda no perfil do estabelecimento.");
      if (!hasPrice) throw new Error(`Indique um preço válido em ${f.currency}.`);
      if (price !== null && (!Number.isFinite(price) || price <= 0)) throw new Error(`Indique um preço válido em ${f.currency}.`);
      const payload = {
        name: f.name.trim(),
        category: f.category,
        price: price as number,
        currency: establishmentCurrency,
        detail: f.detail.trim() || null,
        brand: profile.showBrand ? f.brand.trim() || null : null,
        description: f.description.trim(),
        stock_quantity: profile.stockLabel === null ? null : f.available && Number.isFinite(stock) ? Math.max(0, Math.round(stock)) : 0,
        available: f.available,
        status: (f.publish ? "published" : "draft") as "published" | "draft",
        image_urls: images,
      };
      const jwt = await createAccessToken();
      await saveProduct({ data: { jwt, vendorId: vendor.id, productId: editing?.id ?? null, payload } });
    },
    onSuccess: () => {
      toast.success(editing ? "Alterações guardadas" : f.publish ? "Publicado no catálogo" : "Rascunho guardado");
      qc.invalidateQueries({ queryKey: ["my-products"] });
      qc.invalidateQueries({ queryKey: ["products"] });
      qc.invalidateQueries({ queryKey: ["vendors"] });
      setF({ ...empty, category: defaultCat, currency: vendor.currency_code ?? "" });
      setImages([]);
      onDone();
    },
    onError: (e) => toast.error(e instanceof Error && !("code" in e) ? e.message : "Não foi possível guardar. Tente novamente."),
  });

  async function onFiles(list: FileList | null) {
    if (!list?.length) return;
    const files = Array.from(list).slice(0, 5 - images.length);
    if (!files.length) {
      toast.error("Máximo de 5 imagens por produto.");
      return;
    }
    setUploading(true);
    try {
      const paths: string[] = [];
      for (const file of files) paths.push(await uploadImage(userId, file, "produtos"));
      setImages((cur) => [...cur, ...paths].slice(0, 5));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao carregar imagem");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label={`Nome do ${profile.item} *`} id="pn">
        <Input id="pn" required maxLength={160} value={f.name} onChange={(e) => set("name", e.target.value)} placeholder={profile.namePlaceholder} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Categoria" id="pc">
          <Select value={f.category} onValueChange={(v) => set("category", v)}>
            <SelectTrigger id="pc">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {categoryGroups.length > 0 ? categoryGroups.map((group) => (
                <SelectGroup key={group.label}>
                  <SelectLabel>{group.label}</SelectLabel>
                  {group.items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
                </SelectGroup>
              )) : categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </Field>
        <Field label={`${profile.priceLabel} *`} id="pp">
          <Input id="pp" type="number" inputMode="decimal" min={1} step="any" required value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="1200" />
        </Field>

      </div>
      <div className={profile.stockLabel ? "grid gap-4 sm:grid-cols-2" : "grid gap-4"}>
        <Field label={profile.detailLabel} id="pd">
          <Input id="pd" maxLength={160} value={f.detail} onChange={(e) => set("detail", e.target.value)} placeholder={profile.detailPlaceholder} />
        </Field>
        {profile.stockLabel && (
          <Field label={profile.stockLabel} id="ps">
            <Input id="ps" type="number" min={0} value={f.stock} onChange={(e) => set("stock", e.target.value)} disabled={!f.available} />
          </Field>
        )}
      </div>
      {profile.showBrand && (
        <Field label="Marca" id="pb">
          <Input id="pb" required maxLength={120} value={f.brand} onChange={(e) => set("brand", e.target.value)} placeholder="Indique a marca" />
        </Field>
      )}
      <Field label={profile.descriptionLabel + " (opcional)"} id="pdesc">
        <Textarea id="pdesc" rows={3} maxLength={1000} value={f.description} onChange={(e) => set("description", e.target.value)} />
      </Field>

      <div>
        <Label>Fotografias ({images.length}/5)</Label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {images.map((p) => (
            <div key={p} className="relative h-20 w-20 overflow-hidden rounded-xl border border-border bg-surface">
              {signed.data?.[p] && <img src={signed.data[p]} alt="" className="h-full w-full object-cover" />}
              <button
                type="button"
                onClick={() => setImages((cur) => cur.filter((x) => x !== p))}
                className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-background/80 text-foreground"
                aria-label="Remover imagem"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          {images.length < 5 && (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="grid h-20 w-20 place-items-center rounded-xl border border-dashed border-type/60 bg-surface text-type transition-colors hover:bg-surface-raised"
              aria-label="Adicionar fotografias"
            >
              {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
            </button>
          )}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Escolha da galeria ou tire uma fotografia. Máx. 5 MB cada.</p>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium">
          Disponível
          <Switch checked={f.available} onCheckedChange={(v) => set("available", v)} />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium">
          Publicar no catálogo
          <Switch checked={f.publish} onCheckedChange={(v) => set("publish", v)} />
        </label>
      </div>

      <div className="flex flex-col-reverse gap-2 min-[400px]:flex-row">
        {editing && (
          <Button type="button" variant="glass" size="lg" onClick={onDone}>
            Cancelar
          </Button>
        )}
        <Button type="submit" variant="hero" size="lg" className="flex-1" disabled={save.isPending || uploading}>
          {save.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          {editing ? "Guardar alterações" : f.publish ? `Publicar ${profile.item}` : "Guardar rascunho"}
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
