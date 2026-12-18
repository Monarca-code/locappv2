import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  CalendarDays,
  ChevronDown,
  House,
  MapPin,
  Plus,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { statsQuery } from "@/lib/queries";
import { formatDate, mediaUrl } from "@/lib/locapp";
import { productsQuery, vendorsQuery } from "@/lib/queries";
import { Logo } from "./Logo";
import { useAuth } from "@/hooks/use-auth";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const NAV = [
  { to: "/", label: "Início", icon: House },
  { to: "/pesquisa-ia", label: "Pesquisa", icon: Search },
  { to: "/adicionar", label: "Adicionar", icon: Plus },
  { to: "/eventos", label: "Eventos", icon: CalendarDays },
] as const;

export function SiteHeader() {
  const { user } = useAuth();
  const profileImageValue = user?.prefs ? [user.prefs.avatar_url, user.prefs.avatar, user.prefs.photo_url, user.prefs.profile_image_url, user.prefs.profile_image, user.prefs.logo_url, user.prefs.logo].find((value) => typeof value === "string" && value.trim().length > 0) as string | undefined : undefined;
  const profileImage = mediaUrl(profileImageValue);
  return (
    <header className="glass sticky top-0 z-50 border-b border-border/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-1.5 px-2.5 sm:gap-2 sm:px-5 md:h-14">
        <Link to="/" aria-label="Locapp — página inicial" className="shrink-0">
          <Logo />
        </Link>

        <nav className="ml-2 hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex" aria-label="Navegação principal">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium text-muted-foreground transition hover:text-foreground data-[status=active]:bg-surface-raised data-[status=active]:text-foreground xl:px-3"
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <AreaPicker />
          <Notifications />
          <Link
            to={user ? "/conta" : "/auth"}
            aria-label={user ? "Abrir perfil" : "Entrar ou criar conta"}
            title={user ? "Perfil" : "Entrar"}
            className="hidden h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface text-foreground transition hover:border-highlight/60 hover:text-highlight md:grid"
          >
            <span className="relative grid h-full w-full place-items-center overflow-hidden rounded-lg">
              <UserRound className="h-[18px] w-[18px]" />
              {profileImage && <img src={profileImage} alt="" className="absolute inset-0 h-full w-full rounded-lg object-cover" onError={(event) => event.currentTarget.remove()} />}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}

function AreaPicker() {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex h-9 items-center gap-1 rounded-full border border-border bg-surface px-2 sm:gap-1.5 sm:px-3 sm:text-sm text-xs text-foreground transition hover:border-highlight/60"
          aria-label="Escolher localidade"
        >
          <MapPin className="h-4 w-4 text-highlight" />
          <span className="hidden sm:inline">Localidades</span>
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-2xl border-border bg-popover p-2">
        <p className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-highlight/80">Localidades</p>
        <Link
          to="/estabelecimentos"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition hover:bg-surface-raised"
        >
          <MapPin className="h-4 w-4 text-highlight" /> Ver estabelecimentos
        </Link>
        <p className="px-2 pb-2 pt-1 text-xs text-muted-foreground">Pesquise estabelecimentos e serviços nas localidades disponíveis.</p>
      </PopoverContent>
    </Popover>
  );
}

const SEEN_KEY = "locapp:novidades-vistas";

function Notifications() {
  const hydrated = useHydrated();
  const [open, setOpen] = useState(false);
  const [seenAt, setSeenAt] = useState<number | null>(null);
  const products = useQuery({ ...productsQuery({ limit: 4 }), enabled: hydrated });
  const vendors = useQuery({ ...vendorsQuery({ limit: 3 }), enabled: hydrated });

  useEffect(() => {
    setSeenAt(Number(localStorage.getItem(SEEN_KEY) ?? 0));
  }, []);

  const items = [
    ...(vendors.data ?? []).map((v) => ({
      key: `v-${v.id}`,
      at: v.created_at,
      title: v.business_name,
      text: "Novo estabelecimento na Locapp",
      to: { to: "/empresa/$id" as const, params: { id: v.id } },
      demo: v.is_demo,
    })),
    ...(products.data ?? []).map((p) => ({
      key: `p-${p.id}`,
      at: p.updated_at,
      title: p.name,
      text: p.vendor ? `Atualizado em ${p.vendor.business_name}` : "Produto atualizado",
      to: { to: "/produto/$id" as const, params: { id: p.id } },
      demo: p.is_demo,
    })),
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 6);

  const hasNew = seenAt !== null && items.some((i) => new Date(i.at).getTime() > seenAt);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      const now = Date.now();
      localStorage.setItem(SEEN_KEY, String(now));
      setSeenAt(now);
    }
  }

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface transition hover:border-highlight/60"
          aria-label={hasNew ? "Ver novidades (há novidades)" : "Ver novidades"}
        >
          <Bell className="h-[18px] w-[18px]" />
          {hasNew && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-highlight" />}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 rounded-2xl border-border bg-popover p-2">
        <p className="px-2.5 pb-1 pt-2 font-display text-sm font-semibold">Novidades</p>
        {items.length ? (
          <ul className="max-h-80 overflow-y-auto">
            {items.map((i) => (
              <li key={i.key}>
                <Link
                  {...i.to}
                  onClick={() => setOpen(false)}
                  className="flex items-start gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-surface-raised"
                >
                  <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-highlight/70" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {i.title}
                      {i.demo && <span className="ml-1.5 text-[11px] font-semibold text-warning">Demo</span>}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {i.text}
                      {formatDate(i.at) ? ` · ${formatDate(i.at)}` : ""}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="m-1 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
            <Sparkles className="mb-1 h-4 w-4 text-highlight" />
            Novos estabelecimentos e produtos vão aparecer aqui.
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

