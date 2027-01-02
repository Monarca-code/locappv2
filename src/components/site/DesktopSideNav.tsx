import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, House, Plus, Search } from "lucide-react";

const ITEMS = [
  { to: "/", label: "Início", icon: House },
  { to: "/pesquisa-ia", label: "Pesquisa", icon: Search },
  { to: "/adicionar", label: "Adicionar", icon: Plus },
  { to: "/eventos", label: "Eventos", icon: CalendarDays },
] as const;

export function DesktopSideNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <aside
      aria-label="Navegação principal"
      className="group fixed inset-y-14 left-0 z-40 hidden w-16 border-r border-border/70 bg-background/95 shadow-sm backdrop-blur transition-[width] duration-200 ease-out hover:w-56 focus-within:w-56 md:block"
    >
      <nav className="flex flex-col gap-2 px-2 py-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(item.to + "/");
          return (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={`flex h-11 items-center gap-3 overflow-hidden rounded-xl px-3 text-sm font-medium transition-colors hover:bg-muted ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
