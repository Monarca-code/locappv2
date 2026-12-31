import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Boxes, CalendarDays, House, LayoutDashboard, LogIn, LogOut, Package, Plus, Search, Settings, Store, UserRound, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { signOut as appwriteSignOut } from "@/lib/appwrite-auth";
import { ThemeSetting } from "@/components/site/ThemeToggle";
import { cn } from "@/lib/utils";
import { useMyVendors } from "@/hooks/use-my-vendors";
import { useSignedUrls } from "@/lib/media";

const itemClass =
  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium text-muted-foreground transition-colors data-[status=active]:text-highlight";

export function MobileBottomNav() {
  const { user } = useAuth();
  const vendors = useMyVendors(user?.id);
  const prefs = (user?.prefs ?? {}) as Record<string, unknown>;
  const profilePhoto = typeof prefs.avatar_url === "string" ? prefs.avatar_url : typeof prefs.picture === "string" ? prefs.picture : null;
  const vendorPath = vendors.data?.find((vendor) => vendor.image_url)?.image_url ?? null;
  const signed = useSignedUrls(!profilePhoto && vendorPath ? [vendorPath] : []);
  const profileImage = profilePhoto ?? (vendorPath ? signed.data?.[vendorPath] : null) ?? null;
  const [brokenProfileImage, setBrokenProfileImage] = useState(false);
  useEffect(() => setBrokenProfileImage(false), [profileImage]);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [profileOpen, setProfileOpen] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  if (pathname === "/" && !user) return null;\n  if (pathname === "/auth" || pathname.startsWith("/reset-password")) return null;

  const isBusiness = user?.prefs?.locapp_account_type === "business";

  async function signOut() {
    setProfileOpen(false);
    await qc.cancelQueries();
    qc.clear();
    await appwriteSignOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <>
      {profileOpen && (
        <>
          <button
            type="button"
            aria-label="Fechar menu do perfil"
            className="fixed inset-0 z-[60] bg-black/40 md:hidden"
            onClick={() => setProfileOpen(false)}
          />
          <section
            aria-label="Menu do perfil"
            className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[61] max-h-[75dvh] overflow-y-auto rounded-2xl border border-border bg-popover p-4 shadow-2xl md:hidden"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">{user ? "A minha conta" : "Bem-vindo à Locapp"}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email ?? "Entre para gerir a sua conta"}</p>
              </div>
              <button type="button" onClick={() => setProfileOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-muted" aria-label="Fechar">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1">
              {user ? (
                <>
                  <Link to="/conta" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                    <Settings className="h-4 w-4 text-highlight" /> Minha conta
                  </Link>
                  {isBusiness && (
                    <>
                      <Link to="/painel" search={{ secao: "dashboard" }} onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                        <LayoutDashboard className="h-4 w-4 text-highlight" /> Gestão da empresa
                      </Link>
                      <Link to="/painel" search={{ secao: "produtos" }} onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                        <Package className="h-4 w-4 text-highlight" /> Produtos
                      </Link>
                      <Link to="/painel" search={{ secao: "stock" }} onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                        <Boxes className="h-4 w-4 text-highlight" /> Stock
                      </Link>
                    </>
                  )}
                </>
              ) : (
                <Link to="/auth" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                  <LogIn className="h-4 w-4 text-highlight" /> Entrar ou criar conta
                </Link>
              )}
              <Link to={isBusiness ? "/painel" : "/para-negocios"} search={isBusiness ? { secao: "novo" } : undefined} onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                <Store className="h-4 w-4 text-highlight" /> {isBusiness ? "Adicionar outro estabelecimento" : "Registar um estabelecimento"}
              </Link>
              <Link to="/sobre" onClick={() => setProfileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm hover:bg-muted">
                <UserRound className="h-4 w-4 text-highlight" /> Sobre a Locapp e contactos
              </Link>
            </div>

            <div className="my-3 border-t border-border pt-3">
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Aparência</p>
              <ThemeSetting />
            </div>

            {user && (
              <button type="button" onClick={signOut} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-destructive hover:bg-muted">
                <LogOut className="h-4 w-4" /> Terminar sessão
              </button>
            )}
          </section>
        </>
      )}

      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border/80 bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(0,0,0,0.06)] backdrop-blur-lg md:hidden"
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
          <Link to="/adicionar" className={cn(itemClass, "text-highlight")} aria-label="Adicionar">
            <span className="grid h-9 w-9 -translate-y-1 place-items-center rounded-full bg-primary text-primary-foreground shadow-md">
              <Plus className="h-5 w-5" />
            </span>
            <span className="-mt-1">Adicionar</span>
          </Link>
          <Link to="/eventos" className={itemClass} aria-label="Eventos">
            <CalendarDays className="h-5 w-5" />
            <span>Eventos</span>
          </Link>
          <button type="button" onClick={() => setProfileOpen((v) => !v)} className={cn(itemClass, profileOpen && "text-highlight")} aria-label="Abrir perfil" aria-expanded={profileOpen}>
            {user && profileImage && !brokenProfileImage ? (
              <img src={profileImage} alt="" referrerPolicy="no-referrer" onError={() => setBrokenProfileImage(true)} className="h-6 w-6 rounded-full border border-border object-cover" />
            ) : (
              <UserRound className="h-5 w-5" />
            )}
            <span>Perfil</span>
          </button>
        </div>
      </nav>
    </>
  );
}
