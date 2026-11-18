import { Link, useCanGoBack, useRouter } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/** Goes back in history when the visitor came from inside the app, otherwise opens the fallback page. */
export function BackLink({ fallback = "/estabelecimentos" }: { fallback?: "/estabelecimentos" | "/produtos" | "/farmacias" }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const cls = "inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-highlight";
  if (canGoBack) {
    return (
      <button type="button" onClick={() => router.history.back()} className={cls}>
        <ArrowLeft className="h-4 w-4" /> Voltar
      </button>
    );
  }
  return (
    <Link to={fallback} className={cls}>
      <ArrowLeft className="h-4 w-4" /> Voltar
    </Link>
  );
}
