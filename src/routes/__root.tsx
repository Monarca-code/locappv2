import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Wifi, WifiOff, RefreshCw, MailCheck } from "lucide-react";

import appCss from "../styles.css?url";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { createAccessToken, sendEmailVerification } from "@/lib/appwrite-auth";
import { syncVerifiedBusinessEmail } from "@/lib/locapp-data.functions";
import { SiteHeader } from "@/components/site/SiteHeader";
import { MobileBottomNav } from "@/components/site/MobileBottomNav";
import { Toaster } from "@/components/ui/sonner";
import { THEME_BOOT_SCRIPT } from "@/lib/theme";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-gradient font-display text-7xl font-bold">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          A página que procura não existe ou foi movida.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="bg-primary inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const navigation = [
    { href: "/", label: "Início" },
    { href: "/estabelecimentos", label: "Estabelecimentos" },
    { href: "/produtos", label: "Produtos" },
    { href: "/pesquisa-ia", label: "Pesquisa IA" },
    { href: "/eventos", label: "Eventos" },
    { href: "/para-negocios", label: "Para negócios" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <a href="/" className="shrink-0 font-display text-xl font-bold text-foreground" aria-label="Locapp — início">
            LOCAPP
          </a>
          <nav className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2" aria-label="Navegação principal">
            {navigation.map((item) => (
              <a key={item.href} href={item.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                {item.label}
              </a>
            ))}
          </nav>
          <a href="/auth" className="text-sm font-medium text-primary hover:underline">Entrar</a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-start px-4 py-10 sm:py-16">
        <section className="w-full rounded-2xl border border-border bg-card p-5 sm:p-7" role="alert">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            Esta página não carregou
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ocorreu um problema ao abrir esta página. Podes continuar a navegar pela Locapp usando os links acima.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => {
                router.invalidate();
                reset();
              }}
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Tentar novamente
            </button>
            <a
              href="/"
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              Voltar ao início
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Locapp | Encontre o que precisa, onde estiver" },
      { name: "description", content: "Encontre estabelecimentos, produtos e serviços em diferentes países, com mapa interativo e pesquisa inteligente." },
      { name: "theme-color", content: "#ffffff" },
      { property: "og:site_name", content: "Locapp" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/locapp-logo.jpg", type: "image/jpeg" },
      { rel: "apple-touch-icon", href: "/locapp-logo.jpg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Sora:wght@500;600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt" suppressHydrationWarning>
      <head>
        <HeadContent />
        {/* Applies a saved dark choice before paint (no white flash). */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}


function NetworkStatusBanner() {
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(true);
  const [unstable, setUnstable] = useState(false);
  const [checking, setChecking] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reconnected, setReconnected] = useState(false);

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      setReconnected(false);
      setVisible(true);
      const connection = (navigator as Navigator & {
        connection?: { effectiveType?: string; downlink?: number; addEventListener?: (type: string, listener: () => void) => void; removeEventListener?: (type: string, listener: () => void) => void };
      }).connection;
      setUnstable(Boolean(navigator.onLine && connection &&
        ((connection.effectiveType === "slow-2g" || connection.effectiveType === "2g") ||
          (typeof connection.downlink === "number" && connection.downlink > 0 && connection.downlink < 0.8))));
    };
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    const connection = (navigator as Navigator & { connection?: { addEventListener?: (type: string, listener: () => void) => void; removeEventListener?: (type: string, listener: () => void) => void } }).connection;
    connection?.addEventListener?.("change", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      connection?.removeEventListener?.("change", update);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const timeout = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [visible, online, unstable]);

  async function reconnect() {
    setChecking(true);
    try {
      const response = await fetch("/", { method: "HEAD", cache: "no-store" });
      if (response.ok) {
        await queryClient.invalidateQueries();
        setOnline(true);
        setUnstable(false);
        setReconnected(true);
        setVisible(true);
      } else {
        setOnline(false);
        setReconnected(false);
        setVisible(true);
      }
    } catch {
      setOnline(false);
    } finally {
      setChecking(false);
    }
  }

  if (!visible || (online && !unstable && !reconnected)) return null;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-[4.5rem] z-[100] flex justify-center md:top-20" aria-live="polite">
      <div className={`pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-xl border px-3 py-2.5 shadow-lg backdrop-blur-md ${reconnected ? "border-emerald-300 bg-emerald-50/95 text-emerald-950" : online ? "border-amber-300 bg-amber-50/95 text-amber-950" : "border-red-300 bg-red-50/95 text-red-950"}`}>
        {reconnected ? <Wifi className="h-4 w-4 shrink-0" /> : online ? <AlertTriangle className="h-4 w-4 shrink-0" /> : <WifiOff className="h-4 w-4 shrink-0" />}
        <p className="min-w-0 flex-1 text-xs font-medium leading-snug">
          {reconnected ? "Reconectado com sucesso! A ligação foi restabelecida." : online ? "A ligação está instável. Algumas informações podem demorar a carregar." : "Sem ligação à internet. Verifique a rede para continuar."}
        </p>
        {!reconnected && <button type="button" onClick={reconnect} disabled={checking} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-current/20 px-2 py-1.5 text-xs font-semibold disabled:opacity-60">
          {checking ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
          {checking ? "A verificar" : "Reconectar"}
        </button>}
      </div>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="relative isolate flex min-h-screen flex-col">
          <div className="relative z-10 flex min-h-screen flex-col">
          <SiteHeader />
          <EmailVerificationNotice />
          <NetworkStatusBanner />
          <main className="flex-1 pb-20 md:pb-0">
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </main>
          <MobileBottomNav />
          </div>
        </div>
        <Toaster position="top-center" />
      </AuthProvider>
    </QueryClientProvider>
  );
}


function EmailVerificationNotice() {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!user?.emailVerification) return;
    let active = true;
    void createAccessToken().then((jwt) => syncVerifiedBusinessEmail({ data: { jwt } })).catch((error) => console.warn("Não foi possível sincronizar a verificação das empresas.", error));
    return () => { active = false; };
  }, [user?.id, user?.emailVerification]);
  if (!user || user.emailVerification) return null;

  async function resend() {
    setSending(true);
    try {
      await sendEmailVerification(`${window.location.origin}/verificar-email`);
      setSent(true);
    } catch (error) {
      console.error("Erro ao reenviar confirmação de e-mail", error);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="border-b border-amber-300/60 bg-amber-50 px-4 py-2.5 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <p className="flex min-w-0 items-center gap-2"><MailCheck className="h-4 w-4 shrink-0" /><span>Confirme o e-mail da sua conta para activar a marca de e-mail verificado nas empresas que gere.</span></p>
        <button type="button" onClick={resend} disabled={sending || sent} className="shrink-0 font-semibold underline underline-offset-2 disabled:opacity-60">{sending ? "A enviar…" : sent ? "E-mail enviado" : "Reenviar confirmação"}</button>
      </div>
    </div>
  );
}
