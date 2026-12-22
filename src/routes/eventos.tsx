import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, MapPin, ThumbsUp, Plus, Loader2, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { createAccessToken } from "@/lib/appwrite-auth";
import { createEvent, listPublicEvents, voteForEvent } from "@/lib/locapp-data.functions";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/eventos")({
  validateSearch: (s: Record<string, unknown>) => ({ novo: s.novo === "1" }),
  head: () => ({ meta: [{ title: "Eventos | Locapp" }, { name: "description", content: "Descubra e publique eventos com localização na Locapp." }] }),
  component: EventsPage,
});

function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const search = Route.useSearch();
  const [showForm, setShowForm] = useState(search.novo);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [category, setCategory] = useState("");
  const [startAt, setStartAt] = useState("");
  const [locationName, setLocationName] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [countryName, setCountryName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [timezone, setTimezone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");

  const events = useQuery({
    queryKey: ["public-events", user?.$id ?? "anonymous"],
    queryFn: async () => listPublicEvents({ data: user ? { jwt: await createAccessToken() } : {} }),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
  const publish = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Entre na sua conta para publicar um evento.");
      const jwt = await createAccessToken();
      return createEvent({ data: { jwt, payload: {
        title, description, category, image_url: imageUrl.trim(), start_at: new Date(startAt).toISOString(),
        location_name: locationName, address, country_name: countryName, country_code: countryCode.toUpperCase(), timezone,
        latitude: Number(latitude), longitude: Number(longitude),
      } } });
    },
    onSuccess: (result) => {
      toast.success(result.status === "published" ? "Evento publicado após verificação automática." : "Evento recebido e encaminhado para revisão administrativa.");
      setShowForm(false); setTitle(""); setDescription(""); setImageUrl(""); setCategory(""); setStartAt(""); setLocationName(""); setAddress(""); setLatitude(""); setLongitude("");
      qc.invalidateQueries({ queryKey: ["public-events"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Não foi possível publicar o evento."),
  });
  const vote = useMutation({
    mutationFn: async (eventId: string) => {
      if (!user) throw new Error("Entre na sua conta para votar.");
      const jwt = await createAccessToken();
      return voteForEvent({ data: { jwt, eventId } });
    },
    onMutate: async (eventId) => {
      const queryKey = ["public-events", user?.$id ?? "anonymous"] as const;
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<any[]>(queryKey);
      qc.setQueryData<any[]>(queryKey, (current) =>
        current?.map((event) => event.id !== eventId ? event : {
          ...event,
          liked_by_me: !Boolean(event.liked_by_me),
          votes_count: Math.max(0, Number(event.votes_count ?? 0) + (event.liked_by_me ? -1 : 1)),
        }),
      );
      return { queryKey, previous };
    },
    onSuccess: (result, eventId) => {
      const queryKey = ["public-events", user?.$id ?? "anonymous"] as const;
      qc.setQueryData<any[]>(queryKey, (current) =>
        current?.map((event) => event.id === eventId
          ? { ...event, liked_by_me: result.liked, votes_count: result.votes_count }
          : event),
      );
    },
    onError: (error, _eventId, context) => {
      if (context?.previous) qc.setQueryData(context.queryKey, context.previous);
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o gosto.");
    },
  });

  function locate() {
    if (!navigator.geolocation) return toast.error("Geolocalização não disponível neste dispositivo.");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLatitude(String(pos.coords.latitude)); setLongitude(String(pos.coords.longitude)); },
      () => toast.error("Não foi possível obter a localização. Pode preencher as coordenadas manualmente."),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 pb-28 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="eyebrow">Comunidade Locapp</p><h1 className="mt-2 font-display text-3xl font-extrabold">Eventos</h1><p className="mt-2 text-sm text-muted-foreground">Descubra o que acontece perto de si e participe com o seu voto.</p></div>
        <Button onClick={() => user ? setShowForm(v => !v) : navigate({ to: "/auth", search: { modo: "entrar", redirect: "/eventos?novo=1" } })}><Plus className="mr-2 h-4 w-4"/> {user ? "Publicar evento" : "Entrar para publicar"}</Button>
      </div>
      {showForm && user && (
        <section className="mt-6 rounded-3xl border border-border bg-card p-4 sm:p-6">
          <h2 className="font-display text-xl font-bold">Novo evento</h2>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">Apenas utilizadores com sessão iniciada podem enviar eventos. Os eventos aprovados pelas verificações automáticas são publicados; os casos duvidosos seguem para revisão administrativa. A localização é obrigatória.</p>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={e => {e.preventDefault(); publish.mutate();}}>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="event-title">Título</Label><Input id="event-title" required minLength={3} maxLength={180} value={title} onChange={e=>setTitle(e.target.value)}/></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="event-description">Descrição</Label><Textarea id="event-description" required minLength={10} value={description} onChange={e=>setDescription(e.target.value)}/></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="event-image">Imagem do evento (URL, opcional)</Label><div className="flex items-center gap-2"><ImageIcon className="h-4 w-4 text-muted-foreground"/><Input id="event-image" type="url" value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://..." /></div></div>
            <div className="space-y-1.5"><Label htmlFor="event-category">Categoria (opcional)</Label><Input id="event-category" value={category} onChange={e=>setCategory(e.target.value)} placeholder="Música, desporto, cultura…"/></div>
            <div className="space-y-1.5"><Label htmlFor="event-date">Data e hora</Label><Input id="event-date" type="datetime-local" required value={startAt} onChange={e=>setStartAt(e.target.value)}/></div>
            <div className="space-y-1.5"><Label htmlFor="event-location">Local</Label><Input id="event-location" required value={locationName} onChange={e=>setLocationName(e.target.value)} placeholder="Nome do local"/></div>
            <div className="space-y-1.5"><Label htmlFor="event-address">Endereço</Label><Input id="event-address" value={address} onChange={e=>setAddress(e.target.value)}/></div>
            <div className="space-y-1.5"><Label htmlFor="event-country-name">País</Label><Input id="event-country-name" value={countryName} onChange={e=>setCountryName(e.target.value)} placeholder="Nome do país"/></div>
            <div className="space-y-1.5"><Label htmlFor="event-country">Código do país (ISO 3166-1, opcional)</Label><Input id="event-country" minLength={2} maxLength={2} value={countryCode} onChange={e=>setCountryCode(e.target.value.toUpperCase())} placeholder="US"/></div>
            <div className="space-y-1.5"><Label htmlFor="event-timezone">Fuso horário (IANA)</Label><Input id="event-timezone" maxLength={64} value={timezone} onChange={e=>setTimezone(e.target.value)} placeholder="Europe/Lisbon"/></div>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-2"><Button type="button" variant="outline" onClick={locate}><MapPin className="mr-2 h-4 w-4"/> Usar a minha localização</Button><span className="text-xs text-muted-foreground">{latitude && longitude ? `GPS: ${latitude}, ${longitude}` : "Também pode inserir as coordenadas abaixo."}</span></div>
            <div className="space-y-1.5"><Label htmlFor="event-lat">Latitude</Label><Input id="event-lat" type="number" step="any" required value={latitude} onChange={e=>setLatitude(e.target.value)}/></div>
            <div className="space-y-1.5"><Label htmlFor="event-lng">Longitude</Label><Input id="event-lng" type="number" step="any" required value={longitude} onChange={e=>setLongitude(e.target.value)}/></div>
            <div className="flex gap-2 sm:col-span-2"><Button type="submit" disabled={publish.isPending}>{publish.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin"/>}Publicar evento</Button><Button type="button" variant="ghost" onClick={()=>setShowForm(false)}>Cancelar</Button></div>
          </form>
        </section>
      )}
      <section className="mt-7 grid gap-4 md:grid-cols-2">
        {events.isLoading && <div className="col-span-full py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin"/></div>}
        {events.data?.map((event: any) => (
          <article key={event.id} className="rounded-3xl border border-border bg-card p-5">
            {event.image_url && <img src={event.image_url} alt={`Imagem do evento ${event.title}`} loading="lazy" className="mb-4 aspect-[16/9] w-full rounded-2xl object-cover" />}
            <div className="flex items-center gap-2 text-xs font-medium text-highlight"><CalendarDays className="h-4 w-4"/>{new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short",...(event.timezone?{timeZone:event.timezone}:{})}).format(new Date(event.start_at))}</div>
            <h2 className="mt-3 font-display text-xl font-bold">{event.title}</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{event.description}</p>
            <p className="mt-4 flex items-center gap-2 text-sm"><MapPin className="h-4 w-4 text-highlight"/>{[event.location_name,event.address,event.country_name].filter(Boolean).join(" · ")}</p>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
              <span className="text-sm text-muted-foreground">{Number(event.votes_count ?? 0)} gostos</span>
              <Button
                size="sm"
                variant={event.liked_by_me ? "default" : "outline"}
                aria-pressed={Boolean(event.liked_by_me)}
                disabled={vote.isPending && vote.variables === event.id}
                onClick={() => user ? vote.mutate(event.id) : navigate({to:"/auth",search:{modo:"entrar",redirect:"/eventos"}})}
              >
                <ThumbsUp className={`mr-2 h-4 w-4 transition-transform duration-150 ease-out ${event.liked_by_me ? "fill-current" : ""} active:scale-90`} />
                {event.liked_by_me ? "Gostei" : "Gostar"}
              </Button>
            </div>
          </article>
        ))}
        {!events.isLoading && !events.data?.length && <div className="col-span-full rounded-3xl border border-dashed border-border py-14 text-center"><CalendarDays className="mx-auto h-8 w-8 text-muted-foreground"/><p className="mt-3 font-semibold">Ainda não há eventos aprovados</p><p className="mt-1 text-sm text-muted-foreground">Os eventos enviados ficam visíveis depois da aprovação.</p></div>}
      </section>
    </main>
  );
}
