import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { completeEmailVerification, createAccessToken } from "@/lib/appwrite-auth";
import { syncVerifiedBusinessEmail } from "@/lib/locapp-data.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/verificar-email")({
  validateSearch: (search: Record<string, unknown>) => ({
    userId: typeof search.userId === "string" ? search.userId : "",
    secret: typeof search.secret === "string" ? search.secret : "",
  }),
  head: () => ({ meta: [{ title: "Confirmar e-mail | Locapp" }] }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { userId, secret } = Route.useSearch();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("A confirmar o endereço de e-mail…");

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!userId || !secret) {
        setStatus("error");
        setMessage("A ligação de confirmação está incompleta ou inválida.");
        return;
      }
      try {
        await completeEmailVerification(userId, secret);
        let syncMessage = "O endereço de e-mail foi confirmado.";
        try {
          const jwt = await createAccessToken();
          await syncVerifiedBusinessEmail({ data: { jwt } });
          syncMessage += " A marca de e-mail verificado foi actualizada nas suas empresas.";
        } catch {
          syncMessage += " A confirmação está concluída; a marca será sincronizada quando voltar a entrar na Locapp.";
        }
        if (active) {
          setMessage(syncMessage);
          setStatus("success");
        }
      } catch (error) {
        if (active) {
          setMessage(error instanceof Error ? error.message : "Não foi possível confirmar o e-mail.");
          setStatus("error");
        }
      }
    }
    void verify();
    return () => { active = false; };
  }, [userId, secret]);

  return (
    <main className="mx-auto flex min-h-[65vh] max-w-xl items-center px-4 py-12">
      <section className="w-full rounded-3xl border border-border bg-panel p-7 text-center shadow-card sm:p-9">
        {status === "loading" ? <Loader2 className="mx-auto h-10 w-10 animate-spin text-highlight" /> : status === "success" ? <CheckCircle2 className="mx-auto h-12 w-12 text-success" /> : <XCircle className="mx-auto h-12 w-12 text-destructive" />}
        <h1 className="mt-4 font-display text-2xl font-bold">{status === "loading" ? "A confirmar e-mail" : status === "success" ? "E-mail confirmado" : "Não foi possível confirmar"}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{message}</p>
        {status === "success" && <ShieldCheck className="mx-auto mt-4 h-6 w-6 text-success" />}
        {status === "error" && <p className="mt-3 text-xs text-muted-foreground">Se a ligação expirou, entre na sua conta e solicite um novo e-mail de confirmação.</p>}
        <Button asChild className="mt-6 w-full" variant="hero"><Link to="/painel">Ir para a minha conta</Link></Button>
      </section>
    </main>
  );
}
