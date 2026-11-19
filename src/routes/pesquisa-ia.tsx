import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { z } from "zod";
import {
  ArrowRight,
  Building2,
  Clock3,
  Copy,
  FileText,
  Info,
  Loader2,
  MapPin,
  Package,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { aiSearch } from "@/lib/ai-search.functions";
import type { AiSource } from "@/lib/locapp";
import { formatDate, formatPrice } from "@/lib/locapp";
import { MapView } from "@/components/map/MapView";
import { LogoMark } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ q: z.string().max(1000).optional() });

export const Route = createFileRoute("/pesquisa-ia")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Pesquisa IA | Locapp" },
      { name: "description", content: "Pergunte em linguagem natural e encontre produtos, preços e farmácias publicados na Locapp." },
      { property: "og:title", content: "Locapp AI — Pesquisa inteligente" },
      { property: "og:description", content: "Pesquise produtos, preços e estabelecimentos em Luanda com inteligência artificial." },
    ],
  }),
  component: AiSearchPage,
});

const SUGGESTIONS = [
  { icon: Building2, text: "Que farmácias estão registadas?" },
  { icon: Search, text: "Qual é o termómetro mais barato?" },
  { icon: Package, text: "Onde encontro fraldas para bebé?" },
];

type Turn = { id: number; question: string; answer?: string; sources?: AiSource[]; answeredAt?: string; error?: string };

function AiSearchPage() {
  const { q } = Route.useSearch();
  const search = useServerFn(aiSearch);
  const [text, setText] = useState(q ?? "");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [mapSource, setMapSource] = useState<AiSource | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);
  const ran = useRef(false);

  const mutation = useMutation({
    mutationFn: (query: string) => search({ data: { query } }),
  });

  async function ask(question: string) {
    const value = question.trim();
    if (value.length < 2 || mutation.isPending) return;
    const id = Date.now();
    setTurns((t) => [{ id, question: value }, ...t]);
    setText("");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    try {
      const res = await mutation.mutateAsync(value);
      setTurns((t) =>
        t.map((x) => (x.id === id ? (res.ok ? { ...x, answer: res.answer, sources: res.sources, answeredAt: res.answeredAt } : { ...x, error: res.error }) : x)),
      );
    } catch {
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, error: "Não foi possível contactar a pesquisa. Verifique a ligação." } : x)));
    }
  }

  useEffect(() => {
    if (q && !ran.current) {
      ran.current = true;
      void ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const latest = turns[0];

  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_oklab,var(--primary)_35%,transparent),transparent)]" />
      <div className="mx-auto max-w-4xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
        {/* Brand bar */}
        <div className="glass flex items-center justify-between gap-2 rounded-3xl border border-border px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl border border-highlight/30 bg-background/70 sm:h-12 sm:w-12">
              <LogoMark className="h-7 w-7 sm:h-8 sm:w-8" />
            </span>
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap font-display text-lg font-bold sm:text-xl">Locapp AI</span>
              <span className="rounded-full border border-highlight/60 px-2 py-0.5 text-xs font-bold text-highlight">PRO✦</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <IconBtn label="Copiar última resposta" disabled={!latest?.answer} onClick={() => latest?.answer && navigator.clipboard.writeText(latest.answer).then(() => toast.success("Resposta copiada"))}>
              <Copy className="h-4 w-4" />
            </IconBtn>
            <IconBtn label="Limpar conversa" disabled={!turns.length} onClick={() => setTurns([])}>
              <RotateCcw className="h-4 w-4" />
            </IconBtn>
          </div>
        </div>

        {/* Intro */}
        <section className="mt-8 animate-fade-up sm:mt-10">
          <span className="inline-flex rounded-full border border-highlight/40 bg-accent/40 px-3 py-1.5 sm:px-4 sm:py-2">
            <span className="eyebrow text-[0.62rem] tracking-[0.12em] sm:text-[0.72rem] sm:tracking-[0.22em]">Pesquisa com inteligência artificial</span>
          </span>
          <h1 className="mt-6 font-display text-3xl font-extrabold leading-[1.08] min-[400px]:text-4xl sm:text-6xl">
            Encontre informação.
            <br />
            <span className="text-gradient">Compreenda o essencial.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base text-foreground/80 sm:text-lg">
            Pesquise produtos, preços e estabelecimentos publicados na Locapp. As respostas usam apenas os dados da plataforma e indicam as fontes.
          </p>
        </section>

        {/* Suggestions */}
        <section className="mt-8">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-highlight">
            <Sparkles className="h-4 w-4" /> Perguntas sugeridas
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {SUGGESTIONS.map(({ icon: Icon, text: s }) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                disabled={mutation.isPending}
                className="bg-panel flex items-center gap-3 rounded-2xl border border-border p-4 text-left text-sm font-semibold transition hover:-translate-y-0.5 hover:border-highlight/50 disabled:opacity-60"
              >
                <Icon className="h-6 w-6 shrink-0 text-highlight" />
                {s}
              </button>
            ))}
          </div>
        </section>

        {/* Form */}
        <form
          className="bg-panel shadow-card mt-6 rounded-3xl border border-border p-5 sm:p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <label htmlFor="ai-query" className="font-display text-lg font-semibold">
            O que pretende saber?
          </label>
          <textarea
            id="ai-query"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 1000))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void ask(text);
              }
            }}
            rows={3}
            maxLength={1000}
            placeholder="Ex.: Que farmácias estão abertas 24 horas em Luanda?"
            className="mt-3 w-full resize-none rounded-2xl border border-input bg-background/70 px-4 py-3.5 text-base text-foreground placeholder:text-muted-foreground focus:border-highlight/70 focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
          <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">{text.length}/1000 · Enter para pesquisar</span>
            <Button type="submit" variant="hero" size="lg" disabled={mutation.isPending || text.trim().length < 2}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              Pesquisar <ArrowRight />
            </Button>
          </div>
        </form>

        {/* Results */}
        <div ref={resultsRef} className="scroll-mt-24 pt-8" aria-live="polite">
          {!turns.length ? (
            <div className="rounded-3xl border border-dashed border-border p-10 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-highlight/40 bg-accent/40 text-highlight">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold">Resultado da pesquisa</h2>
              <p className="mt-1 text-sm text-muted-foreground">Escreva uma pergunta para consultar a informação disponível na Locapp.</p>
            </div>
          ) : (
            <div className="space-y-8">
              {turns.map((t) => (
                <TurnView key={t.id} turn={t} onMap={setMapSource} onRetry={() => ask(t.question)} />
              ))}
            </div>
          )}
        </div>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          A IA pode cometer erros. Confirme preços e disponibilidade diretamente com o estabelecimento.
        </p>
      </div>

      {mapSource && mapSource.latitude != null && mapSource.longitude != null && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-background animate-in fade-in" role="dialog" aria-modal="true" aria-label="Mapa do resultado">
          <div className="glass flex h-16 items-center justify-between border-b border-border px-4">
            <div className="min-w-0">
              <p className="truncate font-display font-semibold">{mapSource.vendorName ?? mapSource.title}</p>
              <p className="truncate text-xs text-muted-foreground">{mapSource.address}</p>
            </div>
            <Button variant="glass" onClick={() => setMapSource(null)}>
              Fechar mapa
            </Button>
          </div>
          <MapView
            className="flex-1"
            center={[mapSource.latitude, mapSource.longitude]}
            zoom={15}
            markers={[{ id: mapSource.id, lat: mapSource.latitude, lng: mapSource.longitude, title: mapSource.vendorName ?? mapSource.title, subtitle: mapSource.address }]}
            selectedId={mapSource.id}
          />
        </div>
      )}
    </div>
  );
}

function IconBtn({ label, children, ...props }: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} className="grid h-10 w-10 place-items-center rounded-xl text-foreground/80 transition hover:bg-accent/60 hover:text-foreground disabled:opacity-40" {...props}>
      {children}
    </button>
  );
}

function TurnView({ turn, onMap, onRetry }: { turn: Turn; onMap: (s: AiSource) => void; onRetry: () => void }) {
  const loading = !turn.answer && !turn.error;
  return (
    <article className="animate-fade-up">
      <p className="mb-3 ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-brand px-4 py-2.5 text-sm font-medium text-primary-foreground">{turn.question}</p>
      <div className="bg-panel shadow-card relative overflow-hidden rounded-3xl border border-highlight/30 p-5 sm:p-7">
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-highlight to-transparent" />
        <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
          <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-highlight/60 text-highlight shadow-ring">
            <Sparkles className="h-5 w-5" />
          </span>
          <h2 className="font-display text-xl font-bold">Resultado da pesquisa</h2>
          {turn.answeredAt && (
            <Badge variant="success" className="ml-auto">
              <span className="h-1.5 w-1.5 rounded-full bg-success" /> Atualizado agora
            </Badge>
          )}
        </div>
        <div className="pt-5">
          {loading && (
            <div className="space-y-3" aria-label="A pesquisar">
              <p className="flex items-center gap-2 text-sm text-highlight">
                <Loader2 className="h-4 w-4 animate-spin" /> A consultar os registos da Locapp…
              </p>
              {[90, 75, 82].map((w) => (
                <div key={w} className="h-3.5 animate-pulse rounded-full bg-muted" style={{ width: `${w}%` }} />
              ))}
            </div>
          )}
          {turn.error && (
            <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
              <p className="text-foreground">{turn.error}</p>
              <Button variant="glass" size="sm" className="mt-3" onClick={onRetry}>
                <RotateCcw /> Tentar novamente
              </Button>
            </div>
          )}
          {turn.answer && (
            <div className="space-y-3 text-[15px] leading-relaxed text-foreground/90 [&_li]:ml-5 [&_li]:list-disc [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:space-y-1.5">
              <ReactMarkdown>{turn.answer}</ReactMarkdown>
            </div>
          )}
          {turn.answer && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-border bg-background/50 p-4 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-highlight" />
              Preços e stock são declarados pelas empresas. Novos conteúdos aparecem aqui assim que forem publicados.
            </div>
          )}
        </div>
      </div>

      {!!turn.sources?.length && (
        <div className="mt-5">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-highlight">
            <FileText className="h-4 w-4" /> Fontes consultadas
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {turn.sources.map((s) => (
              <SourceCard key={`${s.kind}-${s.id}`} source={s} onMap={() => onMap(s)} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
}

function SourceCard({ source, onMap }: { source: AiSource; onMap: () => void }) {
  const Icon = source.kind === "produto" ? Package : source.kind === "empresa" ? Building2 : FileText;
  const hasMap = source.latitude != null && source.longitude != null;
  return (
    <div className="bg-panel flex flex-col rounded-2xl border border-border p-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-highlight/30 bg-accent/60 text-highlight">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{source.kind}</span>
            {source.isDemo && <Badge variant="demo">Demo</Badge>}
          </div>
          <p className="truncate font-display font-semibold">{source.title}</p>
          {source.price != null && <p className="text-sm font-semibold text-highlight">{formatPrice(source.price, source.currency)}</p>}
          {source.kind === "produto" && source.vendorName && <p className="truncate text-xs text-muted-foreground">{source.vendorName}</p>}
          {source.kind !== "produto" && source.summary && <p className="line-clamp-2 text-xs text-muted-foreground">{source.summary}</p>}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
        {formatDate(source.updatedAt) && (
          <span className="flex items-center gap-1">
            <Clock3 className="h-3.5 w-3.5" /> {formatDate(source.updatedAt)}
          </span>
        )}
        <span className="ml-auto flex items-center gap-3">
          {hasMap && (
            <button type="button" onClick={onMap} className={cn("flex items-center gap-1 font-semibold text-highlight hover:underline")}>
              <MapPin className="h-3.5 w-3.5" /> Mapa
            </button>
          )}
          {source.kind === "produto" ? (
            <Link to="/produto/$id" params={{ id: source.id }} className="font-semibold text-highlight hover:underline">
              Ver produto →
            </Link>
          ) : (
            source.vendorId && (
              <Link to="/empresa/$id" params={{ id: source.vendorId }} className="font-semibold text-highlight hover:underline">
                Ver empresa →
              </Link>
            )
          )}
        </span>
      </div>
    </div>
  );
}
