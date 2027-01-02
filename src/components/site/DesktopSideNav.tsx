import { CalendarDays, House, Plus, Search } from "lucide-react";
import { Link } from "@tanstack/react-router";

const ITEMS = [
  { to: "/", label: "Início", Icon: House, exact: true },
  { to: "/pesquisa-ia", label: "Pesquisa", Icon: Search },
  { to: "/adicionar", label: "Adicionar", Icon: Plus },
  { to: "/eventos", label: "Eventos", Icon: CalendarDays },
] as const;

export function DesktopSideNav() {
  return (
    <aside className="group fixed inset-y-16 left-0 z-40 hidden w-16 border-r border-border/70 bg-background/95 shadow-sm backdrop-blur-md transition-[width] duration-200 ease-out hover:w-56 focus-within:w-56 md:block">
      <nav aria-label="Navegação principal" className="flex h-full flex-col gap-2 overflow-hidden px-2 py-5">
        {ITEMS.map(({ to, label, Icon, ...item }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: "exact" in item ? item.exact : false }}
            title={label}
            aria-label={label}
            className="flex h-12 w-full shrink-0 items-center gap-4 overflow-hidden rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-surface-raised hover:text-foreground data-[status=active]:bg-surface-raised data-[status=active]:text-highlight"
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className="whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
              {label}
            </span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
