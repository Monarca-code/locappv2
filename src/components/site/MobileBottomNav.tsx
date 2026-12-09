import { Link, useRouterState } from "@tanstack/react-router";
import { Grid2X2, House, Plus, Search, UserRound } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const itemClass =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium text-muted-foreground transition-colors data-[status=active]:text-highlight";

export function MobileBottomNav() {
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (pathname === "/auth" || pathname.startsWith("/reset-password")) return null;

  const addTo = user ? "/painel" : "/para-negocios";
  const profileTo = user ? "/painel" : "/auth";

  return (
    <nav
      aria-label="Navegação móvel"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(0,0,0,0.06)] backdrop-blur-lg md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-xl items-stretch px-2">
        <Link to="/" activeOptions={{ exact: true }} className={itemClass} aria-label="Início">
          <House className="h-5 w-5" />
          <span>Início</span>
        </Link>
        <Link to="/pesquisa-ia" className={itemClass} aria-label="Pesquisa">
          <Search className="h-5 w-5" />
          <span>Pesquisa</span>
        </Link>
        <Link
          to={addTo}
          className={cn(itemClass, "text-highlight")}
          aria-label={user ? "Adicionar publicação" : "Registar negócio"}
        >
          <span className="grid h-9 w-9 -translate-y-1 place-items-center rounded-full bg-primary text-primary-foreground shadow-md">
            <Plus className="h-5 w-5" />
          </span>
          <span className="-mt-1">{user ? "Adicionar" : "Registar"}</span>
        </Link>
        <Link
          to="/estabelecimentos"
          className={itemClass}
          activeOptions={{ includeSearch: false }}
          aria-label="Categorias"
        >
          <Grid2X2 className="h-5 w-5" />
          <span>Categorias</span>
        </Link>
        <Link to={profileTo} className={itemClass} aria-label="Perfil">
          <UserRound className="h-5 w-5" />
          <span>Perfil</span>
        </Link>
      </div>
    </nav>
  );
}
