import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useHydrated, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Briefcase,
  ChevronDown,
  Home,
  Info,
  LayoutDashboard,
  LogIn,
  LogOut,
  Map,
  MapPin,
  Menu,
  Package,
  Sparkles,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { signOut as appwriteSignOut } from "@/lib/appwrite-auth";
import { statsQuery } from "@/lib/queries";
import { CATEGORIES, MUNICIPALITIES, formatDate } from "@/lib/locapp";
import { productsQuery, vendorsQuery } from "@/lib/queries";
import { CategoryIcon } from "@/components/catalog/CategoryIcon";
import { CategoryLink } from "@/components/catalog/CategoryGrid";
import { Logo } from "./Logo";
import { ThemeSetting, ThemeToggle } from "./ThemeToggle";
import { useAuth } from "@/hooks/use-auth";
import { useMyVendors } from "@/hooks/use-my-vendors";
import { useSignedUrls } from "@/lib/media";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Início" },
  { to: "/estabelecimentos", label: "Estabelecimentos" },
  { to: "/farmacias", label: "Farmácias" },
  { to: "/produtos", label: "Produtos e preços" },
  { to: "/pesquisa-ia", label: "Pesquisa IA" },
  { to: "/para-negocios", label: "Para negócios" },
  { to: "/sobre", label: "Sobre" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // Move focus out of the drawer before aria-hidden is applied.
  const closeMenu = useCallback(() => {
    menuButtonRef.current?.focus();
    setOpen(false);
  }, []);

  useEffect(() => {
    closeMenu();
  }, [pathname, closeMenu]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeMenu]);

  return (
    <>
      <header className="glass sticky top-0 z-50 border-b border-border/70">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            ref={menuButtonRef}
            onClick={() => (open ? closeMenu() : setOpen(true))}
            className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-foreground transition hover:border-highlight/60 lg:hidden"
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
                className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:text-foreground data-[status=active]:bg-surface-raised data-[status=active]:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <AreaPicker />
            <ThemeToggle />
            <Notifications />
            <AccountButton />
          </div>
        </div>
      </header>

      {/* Mobile side menu — sits below the header, never covers it */}
      <div
        className={cn(
          "fixed inset-x-0 bottom-0 top-16 z-40 bg-background/80 transition-opacity lg:hidden",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={closeMenu}
        aria-hidden="true"
      />
      <aside
        className={cn(
          "bg-panel fixed bottom-0 left-0 top-16 z-40 flex w-[min(21rem,88vw)] flex-col overflow-y-auto overscroll-contain border-r border-border px-3 pb-6 pt-4 transition-transform duration-300 lg:hidden",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Menu"
        aria-hidden={!open}
      >
        <SideMenu open={open} onNavigate={closeMenu} />
      </aside>
    </>
  );
}

const EXPLORE = [
  { to: "/", label: "Início", icon: Home },
  { to: "/estabelecimentos", label: "Todos os estabelecimentos", icon: Map },
  { to: "/produtos", label: "Produtos e preços", icon: Package },
  { to: "/pesquisa-ia", label: "Pesquisa IA", icon: Sparkles },
] as const;

const itemClass =
  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-muted-foreground transition hover:bg-surface-raised hover:text-foreground data-[status=active]:bg-surface-raised data-[status=active]:text-foreground";

function MenuGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-highlight/80">{title}</p>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

function SideMenu({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { user } = useAuth();
  // Counts load after hydration so the server and first client render match.
  const hydrated = useHydrated();
  const { data: stats } = useQuery({ ...statsQuery(), enabled: hydrated });
  const counts = hydrated ? stats?.categories : undefined;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const tab = open ? 0 : -1;

  async function signOut() {
    onNavigate();
    await qc.cancelQueries();
    qc.clear();
    await appwriteSignOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <>
      <nav aria-label="Menu principal">
        <MenuGroup title="Explorar">
          {EXPLORE.map((item) => (
            <Link key={item.to} to={item.to} activeOptions={{ exact: true, includeSearch: false }} className={itemClass} tabIndex={tab} onClick={onNavigate}>
              <item.icon className="h-[18px] w-[18px] shrink-0 text-highlight" />
              {item.label}
            </Link>
          ))}
        </MenuGroup>

        <MenuGroup title="Estabelecimentos">
          {CATEGORIES.map((c) => {
            const n = counts?.[c.key] ?? 0;
            return (
              <CategoryLink key={c.key} category={c.key} className={itemClass} tabIndex={tab} onClick={onNavigate}>
                <CategoryIcon category={c.key} className="h-[18px] w-[18px] shrink-0 text-highlight" />
                <span className="flex-1 truncate">{c.label}</span>
                {!counts ? null : n > 0 ? (
                  <span className="rounded-full bg-surface-raised px-2 py-0.5 text-xs font-semibold text-foreground">{n}</span>
                ) : (
                  <span className="text-[11px] text-muted-foreground/80">Em breve</span>
                )}
              </CategoryLink>
            );
          })}
        </MenuGroup>

        <MenuGroup title="Zonas de Luanda">
          <div className="flex flex-wrap gap-1.5 px-3 pt-1">
            {MUNICIPALITIES.filter((m) => m !== "Luanda").map((m) => (
              <Link
                key={m}
                to="/estabelecimentos"
                search={{ q: m }}
                tabIndex={tab}
                onClick={onNavigate}
                className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-highlight/50 hover:text-foreground"
              >
                {m}
              </Link>
            ))}
          </div>
        </MenuGroup>

        <MenuGroup title="Para empresas">
          <Link to={user ? "/painel" : "/auth"} className={itemClass} tabIndex={tab} onClick={onNavigate}>
            <LayoutDashboard className="h-[18px] w-[18px] shrink-0 text-highlight" />
            Painel da empresa
          </Link>
          <Link to="/para-negocios" className={itemClass} tabIndex={tab} onClick={onNavigate}>
            <Briefcase className="h-[18px] w-[18px] shrink-0 text-highlight" />
            Registar o meu negócio
          </Link>
        </MenuGroup>

        <MenuGroup title="Aparência">
          <ThemeSetting tabIndex={tab} />
        </MenuGroup>

        <MenuGroup title="Locapp">
          <Link to="/sobre" className={itemClass} tabIndex={tab} onClick={onNavigate}>
            <Info className="h-[18px] w-[18px] shrink-0 text-highlight" />
            Sobre nós
          </Link>
          <Link to="/sobre" hash="contacto" className={itemClass} tabIndex={tab} onClick={onNavigate}>
            <Store className="h-[18px] w-[18px] shrink-0 text-highlight" />
            Contacto, termos e privacidade
          </Link>
        </MenuGroup>
      </nav>

      <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
        {user ? (
          <>
            <p className="text-xs text-muted-foreground">Sessão iniciada como</p>
            <p className="truncate text-sm font-semibold">{user.email}</p>
            <button type="button" onClick={signOut} tabIndex={tab} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-highlight">
              <LogOut className="h-4 w-4" /> Sair da conta
            </button>
          </>
        ) : (
          <>
            <p className="font-display text-sm font-semibold">Tem um negócio?</p>
            <p className="mt-1 text-sm text-muted-foreground">Publique produtos, preços e a sua localização na Locapp.</p>
            <Link to="/auth" tabIndex={tab} onClick={onNavigate} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-highlight">
              <LogIn className="h-4 w-4" /> Entrar ou criar conta
            </Link>
          </>
        )}
      </div>
    </>
  );
}

function AreaPicker() {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="hidden items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm text-foreground transition hover:border-highlight/60 sm:inline-flex"
          aria-label="Escolher zona de Luanda"
        >
          <MapPin className="h-4 w-4 text-highlight" />
          Luanda
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 rounded-2xl border-border bg-popover p-2">
        <p className="px-2 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-highlight/80">Explorar por zona</p>
        <Link
          to="/estabelecimentos"
          onClick={() => setOpen(false)}
          className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-medium transition hover:bg-surface-raised"
        >
          <Map className="h-4 w-4 text-highlight" /> Toda a província de Luanda
        </Link>
        <div className="my-1 h-px bg-border" />
        <div className="grid grid-cols-2 gap-0.5">
          {MUNICIPALITIES.filter((m) => m !== "Luanda").map((m) => (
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
          className="relative grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface transition hover:border-highlight/60"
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

/** Shows the account photo (Google profile picture or the photo of the first registered establishment). */
function AccountButton() {
  const { user } = useAuth();
  const vendors = useMyVendors(user?.id);
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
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
        "grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full transition-colors",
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
