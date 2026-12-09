import { Capacitor } from "@capacitor/core";
import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { z } from "zod";
import { Loader2, MailCheck, ShieldCheck } from "lucide-react";
import {
  signIn,
  signUp,
  sendPasswordRecovery,
  signInWithGoogle,
  startGoogleOAuthMobile,
} from "@/lib/appwrite-auth";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LogoMark } from "@/components/site/Logo";
import { cn } from "@/lib/utils";

const schema = z.object({
  redirect: z.string().optional(),
  modo: z.enum(["entrar", "registar"]).optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: (s) => schema.parse(s),
  head: () => ({
    meta: [
      { title: "Entrar ou criar conta | Locapp" },
      {
        name: "description",
        content: "Aceda à sua conta Locapp para gerir a sua empresa e publicar produtos.",
      },
      { property: "og:title", content: "Entrar na Locapp" },
      {
        property: "og:description",
        content: "Crie a conta da sua empresa e publique produtos em Luanda.",
      },
    ],
  }),
  component: AuthPage,
});

function safeRedirect(r?: string) {
  return r && r.startsWith("/") && !r.startsWith("//") ? r : "/painel";
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"entrar" | "registar" | "recuperar">(search.modo ?? "entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState<"personal" | "business">("personal");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const to = safeRedirect(search.redirect);

  useEffect(() => {
    if (user) navigate({ to, replace: true });
  }, [user, to, navigate]);

  useEffect(() => {
    const handleAuthError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string }>;

      toast.error(
        customEvent.detail?.message ||
          "Não foi possível concluir o login com Google.",
      );
    };

    window.addEventListener("locapp:auth-error", handleAuthError);

    return () => {
      window.removeEventListener("locapp:auth-error", handleAuthError);
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "entrar") {
        await signIn(email, password);
        toast.success("Sessão iniciada");
      } else if (mode === "registar") {
        await signUp(email, password, accountType);
        toast.success("Conta criada e sessão iniciada.");
      } else {
        await sendPasswordRecovery(email, `${window.location.origin}/reset-password`);
        setSent("Se o e-mail existir, receberá uma ligação para definir uma nova palavra-passe.");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro inesperado";
      toast.error(
        /invalid login|invalid credentials|user_invalid_credentials/i.test(msg)
          ? "E-mail ou palavra-passe incorretos."
          : /already registered|already exists|user_already_exists/i.test(msg)
            ? "Este e-mail já tem conta. Entre ou recupere a palavra-passe."
            : /email not confirmed/i.test(msg)
              ? "Confirme o seu e-mail antes de entrar."
              : msg,
      );
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    try {
      if (Capacitor.isNativePlatform()) {
        await startGoogleOAuthMobile();
      } else {
        signInWithGoogle(window.location.origin + "/auth");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível entrar com Google.");
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-10 sm:px-6 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2 lg:items-center">
      <div className="hidden lg:block">
        <p className="eyebrow">Conta Locapp</p>
        <h1 className="mt-3 font-display text-5xl font-extrabold leading-tight">
          Gerir a sua empresa <span className="text-gradient">nunca foi tão simples.</span>
        </h1>
        <ul className="mt-8 space-y-4 text-foreground/85">
          {[
            "Publique produtos e preços em minutos",
            "Fotografias diretamente do telemóvel",
            "Só a sua conta edita os seus produtos",
          ].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-highlight" /> {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="bg-panel shadow-card mx-auto w-full max-w-md rounded-3xl border border-border p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <LogoMark className="h-10 w-10" />
          <div>
            <h2 className="font-display text-xl font-bold">
              {mode === "entrar"
                ? "Entrar"
                : mode === "registar"
                  ? "Criar conta"
                  : "Recuperar palavra-passe"}
            </h2>
            <p className="text-sm text-muted-foreground">Para explorar, participar em eventos ou gerir um negócio</p>
          </div>
        </div>

        {mode !== "recuperar" && (
          <div className="mt-6 grid grid-cols-2 rounded-xl border border-border bg-background p-1">
            {(["entrar", "registar"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setSent(null);
                }}
                className={cn(
                  "rounded-lg py-2 text-sm font-semibold transition",
                  mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {m === "entrar" ? "Entrar" : "Registar"}
              </button>
            ))}
          </div>
        )}

        {sent ? (
          <div className="mt-6 rounded-2xl border border-success/40 bg-success/10 p-5 text-sm">
            <MailCheck className="mb-2 h-6 w-6 text-success" />
            {sent}
            <button
              type="button"
              className="mt-3 block font-semibold text-highlight"
              onClick={() => {
                setSent(null);
                setMode("entrar");
              }}
            >
              Voltar a entrar
            </button>
          </div>
        ) : (
          <>
            {mode !== "recuperar" && (
              <>
                <button
                  type="button"
                  onClick={google}
                  className="btn-google mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors hover:bg-surface"
                >
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continuar com Google
                </button>
                <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" /> ou com e-mail{" "}
                  <span className="h-px flex-1 bg-border" />
                </div>
              </>
            )}
            <form onSubmit={submit} className={cn("space-y-4", mode === "recuperar" && "mt-6")}>
              {mode === "registar" && (
                <fieldset className="space-y-2">
                  <Label>Que tipo de conta pretende criar?</Label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setAccountType("personal")} className={cn("rounded-xl border p-3 text-left text-sm transition", accountType === "personal" ? "border-highlight bg-highlight/10 text-foreground" : "border-border text-muted-foreground")}>
                      <span className="block font-semibold">Pessoal</span>
                      <span className="mt-1 block text-xs">Pesquisar, explorar e participar em eventos.</span>
                    </button>
                    <button type="button" onClick={() => setAccountType("business")} className={cn("rounded-xl border p-3 text-left text-sm transition", accountType === "business" ? "border-highlight bg-highlight/10 text-foreground" : "border-border text-muted-foreground")}>
                      <span className="block font-semibold">Empresarial</span>
                      <span className="mt-1 block text-xs">Gerir estabelecimentos e publicações comerciais.</span>
                    </button>
                  </div>
                </fieldset>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nome@empresa.ao"
                />
              </div>
              {mode !== "recuperar" && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Palavra-passe</Label>
                    {mode === "entrar" && (
                      <button
                        type="button"
                        className="text-xs font-semibold text-highlight"
                        onClick={() => setMode("recuperar")}
                      >
                        Esqueceu-se?
                      </button>
                    )}
                  </div>
                  <Input
                    id="password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete={mode === "entrar" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                  />
                </div>
              )}
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy && <Loader2 className="animate-spin" />}
                {mode === "entrar"
                  ? "Entrar"
                  : mode === "registar"
                    ? "Criar conta"
                    : "Enviar ligação"}
              </Button>
              {mode === "recuperar" && (
                <button
                  type="button"
                  className="w-full text-sm text-muted-foreground hover:text-foreground"
                  onClick={() => setMode("entrar")}
                >
                  Voltar
                </button>
              )}
            </form>
          </>
        )}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Ao continuar aceita os{" "}
          <Link to="/sobre" hash="termos" className="text-highlight">
            termos
          </Link>{" "}
          da Locapp.
        </p>
      </div>
    </div>
  );
}
