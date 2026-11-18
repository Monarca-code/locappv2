import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { KeyRound, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova palavra-passe | Locapp" },
      { name: "description", content: "Defina uma nova palavra-passe para a sua conta Locapp." },
      { property: "og:title", content: "Nova palavra-passe — Locapp" },
      { property: "og:description", content: "Recuperação de acesso à conta Locapp." },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error("A ligação expirou ou é inválida. Peça uma nova.");
      return;
    }
    toast.success("Palavra-passe atualizada");
    navigate({ to: "/painel", replace: true });
  }

  return (
    <div className="mx-auto max-w-md px-4 py-20">
      <form onSubmit={submit} className="bg-panel shadow-card space-y-5 rounded-[2rem] border border-border p-8">
        <KeyRound className="h-8 w-8 text-highlight" />
        <h1 className="font-display text-2xl font-bold">Definir nova palavra-passe</h1>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Nova palavra-passe</Label>
          <Input id="new-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />} Guardar
        </Button>
      </form>
    </div>
  );
}
