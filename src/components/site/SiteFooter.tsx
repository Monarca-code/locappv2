import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

const GROUPS = [
  {
    title: "Explorar",
    links: [
      { to: "/estabelecimentos", label: "Estabelecimentos" },
      { to: "/farmacias", label: "Farmácias" },
      { to: "/produtos", label: "Produtos e preços" },
      { to: "/pesquisa-ia", label: "Pesquisa IA" },
    ],
  },
  {
    title: "Para empresas",
    links: [
      { to: "/auth", label: "Aceder à conta" },
      { to: "/para-negocios", label: "Publicar produtos" },
      { to: "/painel", label: "Painel da empresa" },
    ],
  },
  {
    title: "Locapp",
    links: [
      { to: "/sobre", label: "Sobre nós" },
      { to: "/sobre", hash: "contacto", label: "Contacto" },
      { to: "/sobre", hash: "privacidade", label: "Privacidade" },
      { to: "/sobre", hash: "termos", label: "Termos" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border/70 bg-surface/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Conectando pessoas aos produtos e serviços que importam, em Luanda.
          </p>
        </div>
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="font-display text-sm font-semibold text-foreground">{g.title}</p>
            <ul className="mt-4 space-y-2.5">
              {g.links.map((l) => (
                <li key={l.label}>
                  <Link
                    to={l.to}
                    {...("hash" in l ? { hash: l.hash } : {})}
                    className="text-sm text-muted-foreground transition hover:text-highlight"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-border/60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Locapp</span>
          <span>Luanda, Angola · Preços e stock declarados pelas empresas</span>
        </div>
      </div>
    </footer>
  );
}
