import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Database, Lock, MapPinned, ShieldCheck, Sparkles } from "lucide-react";
import { CATEGORIES } from "@/lib/locapp";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { CategoryLink } from "@/components/catalog/CategoryGrid";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre a Locapp | Perto de si" },
      { name: "description", content: "A Locapp ajuda a encontrar produtos, estabelecimentos e serviços nas localidades onde está disponível, com informação publicada pelas próprias empresas." },
      { property: "og:title", content: "Sobre a Locapp" },
      { property: "og:description", content: "Uma plataforma para localizar produtos, comparar preços e descobrir serviços em diferentes regiões do mundo." },
    ],
  }),
  component: About,
});

const PRINCIPLES = [
  { icon: Database, title: "Dados das empresas", text: "Preços e produtos são publicados diretamente pelos estabelecimentos, com data de atualização." },
  { icon: Sparkles, title: "IA responsável", text: "A pesquisa usa apenas registos da Locapp. Não inventa preços, stock nem contactos." },
  { icon: MapPinned, title: "Mapa real", text: "OpenStreetMap com a localização dos estabelecimentos. O GPS só é pedido quando o utilizador quer." },
  { icon: Lock, title: "Segurança", text: "Cada empresa só gere as suas próprias publicações. Chaves privadas ficam no servidor." },
];

function About() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <section className="max-w-3xl">
        <p className="eyebrow">Sobre nós</p>
        <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight min-[400px]:text-4xl sm:text-6xl">
          O que precisa, <span className="text-gradient">mais perto de si.</span>
        </h1>
        <p className="mt-5 text-lg text-foreground/80">
          A Locapp é uma plataforma para localizar produtos, estabelecimentos e prestadores de serviços. Queremos que qualquer pessoa encontre o
          que precisa na sua zona, compare preços reais e saiba onde comprar — sem perder tempo.
        </p>
      </section>

      <section className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PRINCIPLES.map(({ icon: Icon, title, text }) => (
          <div key={title} className="bg-panel rounded-3xl border border-border p-6">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface-raised text-highlight">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold sm:text-3xl">Expansão por fases</h2>
        <p className="mt-2 text-muted-foreground">As categorias e localidades disponíveis expandem-se à medida que novas empresas se registam.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <CategoryLink
              key={c.key}
              category={c.key}
              className="flex items-center gap-3 rounded-2xl border border-border bg-surface/50 p-4 transition hover:border-highlight/50"
            >
              <CategoryIcon category={c.key} className="h-5 w-5 text-highlight" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{c.label}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.hint}</span>
              </span>
            </CategoryLink>
          ))}
        </div>
      </section>

      <section id="contacto" className="mt-16 scroll-mt-24 grid gap-5 lg:grid-cols-2">
        <div className="bg-panel rounded-3xl border border-border p-7">
          <Compass className="h-7 w-7 text-highlight" />
          <h2 className="mt-4 font-display text-2xl font-bold">Contacto</h2>
          <p className="mt-2 text-muted-foreground">Tem uma empresa, loja ou serviço? Crie a sua conta empresarial e publique na sua região.</p>
          <Button variant="hero" className="mt-6" asChild>
            <Link to="/para-negocios">
              Publicar o meu negócio <ArrowRight />
            </Link>
          </Button>
        </div>
        <div className="space-y-5">
          <div id="privacidade" className="scroll-mt-24 rounded-3xl border border-border bg-surface/50 p-6">
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
              <ShieldCheck className="h-5 w-5 text-highlight" /> Privacidade
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
              A localização do dispositivo só é usada quando a pede e não é guardada. Os dados de conta servem apenas para gerir a sua empresa e
              publicações.
            </p>
          </div>
          <div id="termos" className="scroll-mt-24 rounded-3xl border border-border bg-surface/50 p-6">
            <h3 className="font-display text-lg font-semibold">Termos e condições</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Preços, stock e horários são declarados pelas empresas e podem mudar. Confirme sempre diretamente com o estabelecimento. A Locapp não
              presta aconselhamento médico.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
