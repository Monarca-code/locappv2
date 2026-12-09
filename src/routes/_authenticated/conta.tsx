import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Mail, Phone, ShieldCheck, Store, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMyVendors } from "@/hooks/use-my-vendors";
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

  function changeVendor(vendorId: string) {
    window.localStorage.setItem(`locapp:vendor:${user.id}`, vendorId);
    navigate({ to: "/painel" });
  }
  const details = [
    { label: "Nome", value: user.name || "Não informado", icon: UserRound },
    { label: "E-mail", value: user.email || "Não informado", icon: Mail },
    { label: "Telefone", value: user.phone || "Não informado", icon: Phone },
    { label: "Tipo de conta", value: user.prefs?.locapp_account_type === "business" ? "Conta empresarial" : "Conta pessoal", icon: ShieldCheck },
  ];

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="eyebrow">Área pessoal</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">Minha conta</h1>
      <p className="mt-2 text-sm text-muted-foreground">Consulte os dados pessoais associados à sua conta Locapp. Estes dados são independentes do perfil público dos seus estabelecimentos.</p>
      {vendors.length > 0 && (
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
        <div className="grid gap-3 sm:grid-cols-2">
          {details.map(({ label, value, icon: Icon }) => (
            <div key={label} className="flex min-w-0 items-start gap-3 rounded-2xl border border-border bg-background p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-raised text-type"><Icon className="h-5 w-5" /></span>
              <div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-sm font-semibold">{value}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button asChild variant="outline"><Link to="/painel"><Store className="mr-2 h-4 w-4" /> Gestão da empresa</Link></Button>
        </div>
      </section>
    </main>
  );
}
