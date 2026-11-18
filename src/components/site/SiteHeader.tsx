import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, ChevronDown, LayoutDashboard, MapPin, Menu, Sparkles, UserRound, X } from "lucide-react";
import { Logo } from "./Logo";
import { useAuth } from "@/hooks/use-auth";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início" },
  { to: "/farmacias", label: "Farmácias" },
  { to: "/produtos", label: "Produtos e preços" },
  { to: "/pesquisa-ia", label: "Pesquisa IA" },
  { to: "/para-negocios", label: "Para negócios" },
  { to: "/sobre", label: "Sobre" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="glass sticky top-0 z-50 border-b border-border/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface/70 text-foreground transition hover:border-highlight/60 lg:hidden"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <Link to="/" aria-label="Locapp — página inicial" className="shrink-0">
            <Logo />
          </Link>

          <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Navegação principal">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground data-[status=active]:bg-accent/60 data-[status=active]:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-surface/70 px-3 py-1.5 text-sm text-foreground sm:inline-flex">
              <MapPin className="h-4 w-4 text-highlight" />
              Luanda
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </span>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="relative grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface/70 transition hover:border-highlight/60"
                  aria-label="Ver notificações"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-highlight" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-72 rounded-2xl border-border bg-popover p-4">
                <p className="font-display text-sm font-semibold">Notificações</p>
                <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
                  <Sparkles className="mb-1 h-4 w-4 text-highlight" />
                  Novos estabelecimentos e alertas de preços vão aparecer aqui.
                </div>
              </PopoverContent>
            </Popover>
            <Link
              to={user ? "/painel" : "/auth"}
              className="grid h-10 w-10 place-items-center rounded-full bg-brand text-primary-foreground shadow-glow ring-2 ring-background transition hover:brightness-110"
              aria-label={user ? "Abrir o meu painel" : "Entrar na conta"}
              title={user ? "O meu painel" : "Entrar"}
            >
              {user ? <LayoutDashboard className="h-[18px] w-[18px]" /> : <UserRound className="h-5 w-5" />}
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile side menu — sits below the header, never covers it */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 top-16 z-40 bg-background/70 backdrop-blur-sm transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "bg-panel fixed bottom-0 left-0 top-16 z-40 flex w-[min(20rem,85vw)] flex-col border-r border-border p-4 transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Menu"
        aria-hidden={!open}
      >
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="rounded-xl px-4 py-3 text-base font-medium text-muted-foreground transition hover:bg-accent/50 hover:text-foreground data-[status=active]:bg-accent/70 data-[status=active]:text-foreground"
              tabIndex={open ? 0 : -1}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto rounded-2xl border border-border bg-surface/70 p-4">
          <p className="font-display text-sm font-semibold">Tem um negócio?</p>
          <p className="mt-1 text-sm text-muted-foreground">Publique produtos e preços na Locapp.</p>
          <Link
            to={user ? "/painel" : "/auth"}
            className="mt-3 inline-flex text-sm font-semibold text-highlight"
            tabIndex={open ? 0 : -1}
          >
            {user ? "Abrir painel →" : "Criar conta →"}
          </Link>
        </div>
      </aside>
    </>
  );
}
