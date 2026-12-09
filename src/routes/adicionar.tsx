import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, PackagePlus, Store, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { createAccessToken } from "@/lib/appwrite-auth";
import { getMyVendors } from "@/lib/locapp-data.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/adicionar")({
  head: () => ({ meta: [{ title: "Adicionar | Locapp" }, { name: "description", content: "Publique eventos, produtos e serviços na Locapp." }] }),
  component: AddPage,
});

function AddPage() {
  const { user } = useAuth();
  const vendors = useQuery({
    queryKey: ["my-vendors", user?.id],
    enabled: !!user,
    queryFn: async () => { const jwt = await createAccessToken(); return getMyVendors({ data: { jwt } }); },
  });
  const isBusiness = user?.prefs?.locapp_account_type === "business";
  const hasVendor = (vendors.data?.length ?? 0) > 0;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 pb-28 sm:px-6">
      <p className="eyebrow">Contribuir para a Locapp</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold">O que pretende adicionar?</h1>
      <p className="mt-2 text-sm text-muted-foreground">Partilhe eventos com a comunidade ou publique produtos e serviços do seu estabelecimento.</p>
      <div className="mt-7 grid gap-4 sm:grid-cols-2">
        <Link to="/eventos" search={{ novo: true }} className="group rounded-3xl border border-border bg-card p-5 transition hover:border-highlight/60 hover:shadow-card">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-highlight/10 text-highlight"><CalendarDays className="h-6 w-6"/></span>
          <h2 className="mt-4 font-display text-xl font-bold">Publicar evento</h2>
          <p className="mt-2 min-h-12 text-sm text-muted-foreground">Eventos culturais, desportivos, comunitários e outros. Disponível para contas pessoais e empresariais.</p>
          <span className="mt-4 inline-flex items-center text-sm font-semibold text-highlight">Criar evento <ArrowRight className="ml-2 h-4 w-4"/></span>
        </Link>
        <div className={`rounded-3xl border border-border bg-card p-5 ${isBusiness ? "" : "opacity-80"}`}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><PackagePlus className="h-6 w-6"/></span>
          <h2 className="mt-4 font-display text-xl font-bold">Publicar produto ou serviço</h2>
          <p className="mt-2 min-h-12 text-sm text-muted-foreground">Disponível para contas empresariais com estabelecimento registado e tipo autorizado.</p>
          {isBusiness ? (
            <Button asChild className="mt-4"><Link to="/painel" search={{ publicar: true }}>Abrir publicação empresarial <ArrowRight className="ml-2 h-4 w-4"/></Link></Button>
          ) : (
            <Button asChild variant="outline" className="mt-4"><Link to="/para-negocios"><Store className="mr-2 h-4 w-4"/> Criar conta empresarial</Link></Button>
          )}
          {isBusiness && !vendors.isLoading && !hasVendor && <p className="mt-3 text-xs text-muted-foreground">Primeiro precisa de registar o seu estabelecimento.</p>}
        </div>
      </div>
    </main>
  );
}
