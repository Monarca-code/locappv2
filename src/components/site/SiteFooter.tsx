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
    <footer className="mt-16 border-t border-border/70 bg-surface/40 sm:mt-24">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[1.4fr_repeat(3,1fr)] md:gap-10">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Conectando pessoas aos produtos e serviços que importam, em diferentes países.
          </p>
        </div>
        {GROUPS.map((g) => (
          <div key={g.title}>
            <p className="font-display text-sm font-semibold text-foreground">{g.title}</p>
            <ul className="mt-3 space-y-2 sm:mt-4 sm:space-y-2.5">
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
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2 text-xs text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Locapp</span>
          <span>Disponível em diferentes países · Preços e stock declarados pelas empresas</span>
        </div>
      </div>
    </footer>
  );
}
