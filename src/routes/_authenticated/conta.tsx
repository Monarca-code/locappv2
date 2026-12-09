import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ChevronDown, Mail, Phone, ShieldCheck, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMyVendors } from "@/hooks/use-my-vendors";
import { updateAccountProfile, updateAccountType } from "@/lib/appwrite-auth";
import { categoryInfo } from "@/lib/locapp";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({ meta: [{ title: "Minha conta | Locapp" }, { name: "description", content: "Dados pessoais da sua conta Locapp." }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const vendorsQ = useMyVendors(user.id);
  const vendors = vendorsQ.data ?? [];
  const prefs = user.prefs ?? {};
  const initialName = user.name?.trim() || (typeof prefs.name === "string" ? prefs.name : "") || (typeof prefs.full_name === "string" ? prefs.full_name : "");
  const initialPhone = user.phone?.trim() || (typeof prefs.phone === "string" ? prefs.phone : "") || (typeof prefs.telefone === "string" ? prefs.telefone : "");
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [saving, setSaving] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [creatingBusiness, setCreatingBusiness] = useState(false);
  const isBusinessAccount = prefs.locapp_account_type === "business" || vendors.length > 0;

  function changeVendor(vendorId: string) {
    window.localStorage.setItem(`locapp:vendor:${user.id}`, vendorId);
    navigate({ to: "/painel" });
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      await updateAccountProfile(name, phone);
      toast.success("Dados pessoais atualizados.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar os dados.");
    } finally {
      setSaving(false);
    }
  }

  const details = [
    { label: "Nome", value: name.trim() || "Não informado", icon: UserRound },
    { label: "E-mail", value: user.email || "Não informado", icon: Mail },
    { label: "Telefone", value: phone.trim() || "Não informado", icon: Phone },
    { label: "Tipo de conta", value: prefs.locapp_account_type === "business" ? "Conta empresarial" : "Conta pessoal", icon: ShieldCheck },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="eyebrow">Área pessoal</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Minha conta</h1>
      <p className="mt-2 text-sm text-muted-foreground">Consulte e atualize os dados pessoais associados à sua conta Locapp. Estes dados são independentes do perfil público dos seus estabelecimentos.</p>
      {isBusinessAccount && vendors.length > 0 && (
        <section className="bg-panel mt-6 rounded-3xl border border-border p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">Mudar de empresa</h2>
              <p className="mt-1 text-sm text-muted-foreground">Selecione um dos estabelecimentos associados à sua conta para abrir o respetivo painel.</p>
            </div>
            <div className="w-full sm:max-w-sm">
              <Select onValueChange={changeVendor}>
                <SelectTrigger aria-label="Selecionar empresa" className="w-full">
                  <SelectValue placeholder="Selecionar empresa" />
                </SelectTrigger>
                <SelectContent>
                  {vendors.map((vendor) => (
                    <SelectItem key={vendor.id} value={vendor.id}>
                      {vendor.business_name} · {categoryInfo(vendor.category).singular}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </section>
      )}
      <section className="bg-panel mt-6 rounded-3xl border border-border p-4 sm:p-7">
<div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">Dados pessoais</h2>
            <p className="mt-1 text-sm text-muted-foreground">Consulte os dados associados à sua conta.</p>
          </div>
          <Button type="button" variant="outline" aria-expanded={editProfileOpen} aria-controls="account-profile-editor" onClick={() => setEditProfileOpen((value) => !value)}>
            {editProfileOpen ? "Fechar edição" : "Editar dados"}
            <ChevronDown className={`ml-2 h-4 w-4 transition-transform ${editProfileOpen ? "rotate-180" : ""}`} />
          </Button>
        </div>
        {editProfileOpen && (
          <div id="account-profile-editor" className="mt-4 rounded-2xl border border-border bg-background p-4">
            <p className="text-sm text-muted-foreground">Atualize o seu nome e telefone. O nome é guardado na conta Appwrite e o telefone nas preferências privadas.</p>
            <form onSubmit={saveProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="account-name">Nome completo</Label>
                <Input id="account-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="O seu nome completo" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="account-phone">Telefone</Label>
                <Input id="account-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+244 9XX XXX XXX" />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={saving}>{saving ? "A guardar..." : "Guardar dados pessoais"}</Button>
              </div>
            </form>
          </div>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {details.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-background p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-raised text-type"><Icon className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-semibold">{value}</p></div>
            </div>
          ))}
        </div>
        {isBusinessAccount ? (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="outline"><Link to="/painel"><Store className="mr-2 h-4 w-4" /> Gestão da empresa</Link></Button>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-border bg-background p-4 sm:p-5">
            <h3 className="font-display font-semibold">Tem uma empresa ou estabelecimento?</h3>
            <p className="mt-1 text-sm text-muted-foreground">Crie uma área empresarial para registar o seu estabelecimento e gerir as informações que serão apresentadas na Locapp.</p>
            <Button type="button" className="mt-4" disabled={creatingBusiness} onClick={async () => {
              setCreatingBusiness(true);
              try {
                await updateAccountType("business");
                toast.success("Área empresarial ativada.");
                navigate({ to: "/painel" });
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Não foi possível ativar a área empresarial.");
              } finally {
                setCreatingBusiness(false);
              }
            }}>
              <Store className="mr-2 h-4 w-4" /> {creatingBusiness ? "A preparar..." : "Criar conta empresarial"}
            </Button>
          </div>
        )}
      </section>
    </main>
  );
}
