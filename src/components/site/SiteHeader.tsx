import { useEffect, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  Map,
  MapPin,
  Sparkles,
  UserRound,
} from "lucide-react";
import { statsQuery } from "@/lib/queries";
import { ANGOLA_PROVINCES, formatDate } from "@/lib/locapp";
import { productsQuery, vendorsQuery } from "@/lib/queries";
import { Logo } from "./Logo";
import { useAuth } from "@/hooks/use-auth";
import { useMyVendors } from "@/hooks/use-my-vendors";
import { useSignedUrls } from "@/lib/media";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início" },
  { to: "/estabelecimentos", label: "Estabelecimentos" },
  { to: "/produtos", label: "Produtos e preços" },
  { to: "/pesquisa-ia", label: "Pesquisa IA" },
  { to: "/eventos", label: "Eventos" },
  { to: "/para-negocios", label: "Para negócios" },
  { to: "/sobre", label: "Sobre" },
] as const;

export function SiteHeader() {
  return (
    <header className="glass sticky top-0 z-50 border-b border-border/70">
      <div className="mx-auto flex min-h-[52px] max-w-7xl items-center gap-2 px-3 py-0.5 sm:px-5">
        <Link to="/" aria-label="Locapp — página inicial" className="shrink-0">
          <Logo className="scale-[0.82] origin-left" />
        </Link>

        <nav className="ml-2 hidden min-w-0 flex-1 items-center justify-center gap-0 2xl:flex" aria-label="Navegação principal">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.to === "/" }}
              className="whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium text-muted-foreground transition hover:text-foreground data-[status=active]:bg-surface-raised data-[status=active]:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <AreaPicker />
          <Notifications />
          <AccountButton />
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
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] text-foreground transition hover:border-highlight/60 sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs"
          aria-label="Escolher localidade"
        >
          <MapPin className="h-3.5 w-3.5 shrink-0 text-highlight sm:h-4 sm:w-4" />
          Localidades
          <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground sm:h-3.5 sm:w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-2xl border-border bg-popover p-2">
        <p className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-highlight/80">Localidades</p>
        <Link
          to="/estabelecimentos"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition hover:bg-surface-raised"
        >
          <Map className="h-4 w-4 text-highlight" /> No país
        </Link>
        <div className="my-1 h-px bg-border" />
        <div className="grid grid-cols-2 gap-0.5">
          {ANGOLA_PROVINCES.map((m) => (
            <Link
              key={m}
              to="/estabelecimentos"
              search={{ q: m }}
              onClick={() => setOpen(false)}
              className="truncate rounded-xl px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-surface-raised hover:text-foreground"
            >
              {m}
            </Link>
          ))}
        </div>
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
          className="relative grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-border bg-surface transition hover:border-highlight/60 sm:h-9 sm:w-9"
          aria-label={hasNew ? "Ver novidades (há novidades)" : "Ver novidades"}
        >
          <Bell className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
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

/** Shows the account photo (Google profile picture or the photo of the first registered establishment). */
function AccountButton() {
  const { user } = useAuth();
  const vendors = useMyVendors(user?.id);
  const meta = (user?.prefs ?? {}) as Record<string, unknown>;
  const profilePhoto = typeof meta["avatar_url"] === "string" ? (meta["avatar_url"] as string) : typeof meta["picture"] === "string" ? (meta["picture"] as string) : null;
  const vendorPath = vendors.data?.find((v) => v.image_url)?.image_url ?? null;
  const signed = useSignedUrls(!profilePhoto && vendorPath ? [vendorPath] : []);
  const photo = profilePhoto ?? (vendorPath ? signed.data?.[vendorPath] : null) ?? null;
  const [broken, setBroken] = useState(false);
  const name = (typeof meta["full_name"] === "string" ? (meta["full_name"] as string) : null) ?? vendors.data?.[0]?.business_name ?? user?.email ?? "";
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <Link
      to={user ? "/painel" : "/auth"}
      className={cn(
        "hidden h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full transition-colors sm:grid sm:h-9 sm:w-9",
        user && photo && !broken ? "border border-border bg-surface" : "bg-primary text-primary-foreground hover:bg-primary/90",
      )}
      aria-label={user ? "Abrir o meu painel" : "Entrar na conta"}
      title={user ? "O meu painel" : "Entrar"}
    >
      {user ? (
        photo && !broken ? (
          <img src={photo} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
        ) : initial ? (
          <span className="font-display text-sm font-bold">{initial}</span>
        ) : (
          <LayoutDashboard className="h-[18px] w-[18px]" />
        )
      ) : (
        <UserRound className="h-5 w-5" />
      )}
    </Link>
  );
}
