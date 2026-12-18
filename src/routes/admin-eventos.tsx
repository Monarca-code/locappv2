import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createAccessToken } from "@/lib/appwrite-auth";
import { listPendingEventsForAdmin, moderateEvent } from "@/lib/locapp-data.functions";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin-eventos")({
  head: () => ({ meta: [{ title: "Moderação de eventos | Locapp" }] }),
  component: AdminEventsPage,
});

function AdminEventsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const pending = useQuery({
    queryKey: ["admin-pending-events"],
    enabled: Boolean(user),
    queryFn: async () => listPendingEventsForAdmin({ data: { jwt: await createAccessToken() } }),
    retry: false,
  });
  const moderation = useMutation({
    mutationFn: async ({ eventId, decision }: { eventId: string; decision: "approve" | "reject" }) => {
      if (!user) throw new Error("Entre na sua conta.");
      return moderateEvent({ data: { jwt: await createAccessToken(), eventId, decision, reason: decision === "reject" ? "Não cumpre os critérios de publicação." : "" } });
    },
    onSuccess: (result) => {
      toast.success(result.status === "published" ? "Evento aprovado e publicado." : "Evento rejeitado.");
      queryClient.invalidateQueries({ queryKey: ["admin-pending-events"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Não foi possível moderar o evento."),
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-6">
      <p className="eyebrow">Gestão da comunidade</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold">Moderação de eventos</h1>
      <p className="mt-2 text-sm text-muted-foreground">Analise os eventos sinalizados pelas verificações automáticas antes de os publicar.</p>
      {pending.isLoading && <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin" /></div>}
      {pending.isError && <p className="mt-6 rounded-xl border border-border p-4 text-sm text-muted-foreground">Não foi possível carregar a fila. Confirme se a sua conta está autorizada como administradora.</p>}
      {pending.data?.length === 0 && <p className="mt-6 rounded-xl border border-border p-6 text-sm text-muted-foreground">Não existem eventos pendentes de revisão.</p>}
      <section className="mt-6 grid gap-4">
        {pending.data?.map((event: any) => (
          <article key={event.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold">{event.title}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{[event.location_name,event.country_name].filter(Boolean).join(" · ")} · {event.start_at ? new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short",...(event.timezone?{timeZone:event.timezone}:{})}).format(new Date(event.start_at)) : "Data não indicada"}</p>
              </div>
              <span className="rounded-full bg-muted px-3 py-1 text-xs">Pendente</span>
            </div>
            {event.image_url && <img src={event.image_url} alt={`Imagem do evento ${event.title}`} loading="lazy" className="mt-3 aspect-[16/9] w-full max-w-xl rounded-xl object-cover" />}
            <p className="mt-3 whitespace-pre-wrap text-sm">{event.description}</p>
            {Array.isArray(event.moderation_reasons) && event.moderation_reasons.length > 0 && (
              <div className="mt-4 rounded-xl bg-muted/60 p-3">
                <p className="text-xs font-semibold">Motivos da sinalização automática</p>
                <ul className="mt-1 list-disc pl-5 text-xs text-muted-foreground">{event.moderation_reasons.map((reason: string) => <li key={reason}>{reason}</li>)}</ul>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" disabled={moderation.isPending} onClick={() => moderation.mutate({ eventId: event.id, decision: "approve" })}><Check className="mr-2 h-4 w-4" /> Aprovar e publicar</Button>
              <Button size="sm" variant="outline" disabled={moderation.isPending} onClick={() => moderation.mutate({ eventId: event.id, decision: "reject" })}><X className="mr-2 h-4 w-4" /> Rejeitar</Button>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
