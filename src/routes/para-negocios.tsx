import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Camera, CheckCircle2, MapPin, Store, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/para-negocios")({
  head: () => ({
    meta: [
      { title: "Para negócios — Publique produtos | Locapp" },
      { name: "description", content: "Crie a conta da sua empresa e publique produtos, preços e stock na sua região." },
      { property: "og:title", content: "Publique o seu negócio na Locapp" },
      { property: "og:description", content: "Chegue a mais clientes: publique produtos, preços e localização." },
    ],
  }),
  component: ForBusiness,
});

const STEPS = [
  { icon: UserPlus, title: "Crie a conta", text: "Registo com e-mail ou Google, em menos de um minuto." },
  { icon: Store, title: "Registe o estabelecimento", text: "Nome comercial, contactos, morada e ponto no mapa." },
  { icon: Camera, title: "Publique produtos", text: "Nome, preço na moeda local, stock e fotografias da galeria." },
  { icon: BarChart3, title: "Mantenha atualizado", text: "Edite preços, pause ou republique quando quiser." },
];

function ForBusiness() {
  const { user } = useAuth();
  const target = user ? "/painel" : "/auth";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="eyebrow">Para farmácias e negócios</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight min-[400px]:text-4xl sm:text-6xl">
            Coloque o seu negócio <span className="text-gradient">no mapa do país.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-foreground/80">
            Quem procura um produto na Locapp encontra a sua empresa, o preço e o caminho até si. Gratuito para começar.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button variant="hero" size="xl" className="w-full sm:w-auto" asChild>
              <Link to={target}>
                {user ? "Abrir o meu painel" : "Criar conta empresarial"} <ArrowRight />
              </Link>
            </Button>
            {!user && (
              <Button variant="glass" size="xl" className="w-full sm:w-auto" asChild>
                <Link to="/auth">Já tenho conta</Link>
              </Button>
            )}
          </div>
        </div>
        <div className="bg-panel shadow-card rounded-3xl border border-border p-6">
          <p className="eyebrow">Pré-visualização</p>
          <div className="mt-4 rounded-2xl border border-border bg-background p-4">
            <div className="flex items-center gap-3">
              <span className="bg-primary grid h-12 w-12 place-items-center rounded-2xl text-primary-foreground">
                <Store className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display font-semibold">A sua farmácia</p>
                <p className="flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5 text-highlight" /> Perto de si
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {[
                ["Paracetamol 500 mg", "1 200 (moeda local)"],
                ["Termómetro digital", "8 500 (moeda local)"],
                ["Gel de mãos 250 ml", "950 (moeda local)"],
              ].map(([n, p]) => (
                <li key={n} className="flex justify-between rounded-xl bg-surface px-3 py-2">
                  <span>{n}</span>
                  <span className="font-semibold text-highlight">{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Exemplo ilustrativo.</p>
        </div>
      </section>

      <section className="mt-20">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Como funciona</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="bg-panel relative rounded-3xl border border-border p-6">
              <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-foreground/10">{i + 1}</span>
              <Icon className="h-6 w-6 text-highlight" />
              <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16 rounded-3xl border border-border bg-card p-8">
        <h2 className="font-display text-2xl font-bold">Regras simples e transparentes</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            "Cada empresa só edita as suas próprias publicações",
            "Preços na moeda do estabelecimento, com data de atualização visível",
            "Produtos podem ficar em rascunho até estarem prontos",
            "Fotografias carregadas diretamente do telemóvel",
          ].map((t) => (
            <li key={t} className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="h-4 w-4 text-success" /> {t}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
