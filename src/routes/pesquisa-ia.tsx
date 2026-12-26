import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { z } from "zod";
import {
  ArrowUp,
  Building2,
  FileText,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Package,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { aiSearch } from "@/lib/ai-search.functions";
import type { AiSource } from "@/lib/locapp";
import { formatPrice } from "@/lib/locapp";
import { MapView } from "@/components/map/MapView";
import { Button } from "@/components/ui/button";

const searchSchema = z.object({ q: z.string().max(1000).optional() });

export const Route = createFileRoute("/pesquisa-ia")({
  validateSearch: (s) => searchSchema.parse(s),
  head: () => ({
    meta: [
      { title: "Pesquisa IA | Locapp" },
      { name: "description", content: "Pergunte em linguagem natural e encontre produtos, preços e farmácias publicados na Locapp." },
      { property: "og:title", content: "Locapp AI — Pesquisa inteligente" },
      { property: "og:description", content: "Pesquise produtos, preços e estabelecimentos nas localidades disponíveis com inteligência artificial." },
    ],
  }),
  component: AiSearchPage,
});

type Turn = { id: number; question: string; answer?: string; sources?: AiSource[]; error?: string };

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function AiSearchPage() {
  const { q } = Route.useSearch();
  const search = useServerFn(aiSearch);
  const [text, setText] = useState(q ?? "");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [historyReady, setHistoryReady] = useState(false);
  const [mapSource, setMapSource] = useState<AiSource | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceBaseTextRef = useRef("");
  const resultsRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const ran = useRef(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("locapp:ai-search-history");
      if (saved) {
        const parsed = JSON.parse(saved) as Turn[];
        if (Array.isArray(parsed)) {
          setTurns(parsed.filter((turn) =>
            turn && typeof turn.id === "number" && typeof turn.question === "string"
            && (typeof turn.answer === "string" || typeof turn.error === "string" || turn.answer === undefined)
          ).slice(-20));
        }
      }
    } catch {
      localStorage.removeItem("locapp:ai-search-history");
    } finally {
      setHistoryReady(true);
    }
  }, []);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, 160);
    textarea.style.height = `${Math.max(nextHeight, 40)}px`;
    textarea.style.overflowY = textarea.scrollHeight > 160 ? "auto" : "hidden";
  }, [text]);

  useEffect(() => {
    if (!historyReady) return;
    try {
      localStorage.setItem("locapp:ai-search-history", JSON.stringify(turns.slice(-20)));
    } catch {
      // A pesquisa continua funcional mesmo quando o armazenamento local está indisponível.
    }
  }, [turns, historyReady]);

  function toggleVoiceInput() {
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceError("O reconhecimento de voz não é suportado neste navegador. Utilize o Chrome ou escreva a pergunta.");
      return;
    }

    setVoiceError("");
    // Guarda o texto existente uma única vez; os eventos seguintes substituem a transcrição anterior.
    voiceBaseTextRef.current = text.trim();
    const recognition = new Recognition();
    recognition.lang = "pt-PT";
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join(" ")
        .trim();
      const baseText = voiceBaseTextRef.current;
      setText([baseText, transcript].filter(Boolean).join(" ").slice(0, 1000));
    };
    recognition.onerror = () => {
      setIsListening(false);
      setVoiceError("Não foi possível reconhecer a voz. Verifique a permissão do microfone e tente novamente.");
    };
    recognition.onend = () => {
      setIsListening(false);
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      setVoiceError("Não foi possível iniciar o microfone. Tente novamente.");
    }
  }

  useEffect(() => () => {
    recognitionRef.current?.abort();
  }, []);

  const mutation = useMutation({
    mutationFn: (query: string) => search({ data: { query } }),
  });

  async function ask(question: string) {
    const value = question.trim();
    if (value.length < 2 || mutation.isPending) return;
    const id = Date.now();
    setTurns((current) => [...current, { id, question: value }]);
    setText("");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
    try {
      const res = await mutation.mutateAsync(value);
      setTurns((current) =>
        current.map((turn) =>
          turn.id === id
            ? res.ok
              ? { ...turn, answer: res.answer, sources: res.sources }
              : { ...turn, error: res.error }
            : turn,
        ),
      );
    } catch {
      setTurns((current) =>
        current.map((turn) =>
          turn.id === id ? { ...turn, error: "Não foi possível contactar a pesquisa. Verifique a ligação." } : turn,
        ),
      );
    }
  }

  useEffect(() => {
    if (q && !ran.current) {
      ran.current = true;
      void ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <main className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-5xl flex-col px-4 pb-4 pt-6 sm:px-8">
      {turns.length > 0 && (
        <div className="mb-4 flex justify-end">
          <button
            type="button"
            onClick={() => setTurns([])}
            className="inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <RotateCcw className="h-4 w-4" /> Nova conversa
          </button>
        </div>
      )}

      <section
        ref={resultsRef}
        aria-live="polite"
        className={turns.length ? "flex-1 space-y-10 pb-8" : "flex flex-1 items-center justify-center pb-28"}
      >
        {turns.length === 0 ? (
          <div className="w-full max-w-3xl -translate-y-8 text-center">
            <h1 className="mb-10 font-display text-3xl font-medium tracking-tight text-foreground sm:text-5xl">
              Por onde começamos?
            </h1>
            <p className="text-sm text-muted-foreground">Pesquise produtos, preços e estabelecimentos na Locapp.</p>
          </div>
        ) : (
          turns.map((turn) => <TurnView key={turn.id} turn={turn} onMap={setMapSource} onRetry={() => ask(turn.question)} />)
        )}
      </section>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void ask(text);
        }}
        className="sticky bottom-3 z-20 mx-auto w-full max-w-3xl rounded-[2rem] border border-border bg-surface-raised px-4 py-3 shadow-lg shadow-black/5 focus-within:border-highlight/50 sm:px-6"
      >
        <label htmlFor="ai-query" className="sr-only">Pergunte à Locapp</label>
        <div className="flex items-end gap-3">
          <textarea
            ref={textareaRef}
            id="ai-query"
            value={text}
            onChange={(event) => setText(event.target.value.slice(0, 1000))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void ask(text);
              }
            }}
            rows={1}
            maxLength={1000}
            placeholder="Pergunte qualquer coisa à Locapp..."
            style={{ height: 40 }}
            className="min-h-10 max-h-40 flex-1 resize-none overflow-y-hidden border-0 bg-transparent px-1 py-2 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground focus:ring-0"
          />
          <Button
            type="button"
            size="icon"
            variant={isListening ? "destructive" : "glass"}
            className="h-10 w-10 shrink-0 rounded-full"
            onClick={toggleVoiceInput}
            disabled={mutation.isPending}
            aria-label={isListening ? "Parar gravação" : "Pesquisar por voz"}
            title={isListening ? "Parar gravação" : "Pesquisar por voz"}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </Button>
          <Button
            type="submit"
            size="icon"
            className="h-10 w-10 shrink-0 rounded-full"
            disabled={mutation.isPending || text.trim().length < 2}
            aria-label="Enviar pergunta"
          >
            {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <ArrowUp className="h-5 w-5" />}
          </Button>
        </div>
      </form>
      {voiceError && (
        <p role="status" className="mx-auto mt-2 max-w-3xl text-center text-xs text-destructive">{voiceError}</p>
      )}
      {isListening && (
        <p role="status" className="mx-auto mt-2 max-w-3xl text-center text-xs text-highlight">A ouvir… Fale agora.</p>
      )}
      <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
        Enter para enviar · Shift + Enter para nova linha
      </p>
      <p className="mx-auto mt-1 max-w-3xl text-center text-[11px] text-muted-foreground">
        A Locapp AI pode cometer erros. Confirme os dados e preços junto dos estabelecimentos.
      </p>

      {mapSource && mapSource.latitude != null && mapSource.longitude != null && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-background" role="dialog" aria-modal="true" aria-label="Mapa do resultado">
          <div className="glass flex h-16 items-center justify-between border-b border-border px-4">
            <div className="min-w-0">
              <p className="truncate font-display font-semibold">{mapSource.vendorName ?? mapSource.title}</p>
              <p className="truncate text-xs text-muted-foreground">{mapSource.address}</p>
            </div>
            <Button variant="glass" onClick={() => setMapSource(null)}>Fechar mapa</Button>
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
    </main>
  );
}

function TurnView({ turn, onMap, onRetry }: { turn: Turn; onMap: (source: AiSource) => void; onRetry: () => void }) {
  const loading = !turn.answer && !turn.error;
  return (
    <article className="mx-auto w-full max-w-3xl space-y-7">
      <p className="ml-auto w-fit max-w-[85%] rounded-3xl rounded-br-md bg-primary px-5 py-3 text-sm leading-relaxed text-primary-foreground">
        {turn.question}
      </p>

      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full border border-highlight/40 text-highlight">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1 pt-1">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> A pensar...
            </p>
          )}
          {turn.error && (
            <div className="text-sm text-destructive">
              <p>{turn.error}</p>
              <button type="button" onClick={onRetry} className="mt-2 inline-flex items-center gap-2 font-medium hover:underline">
                <RotateCcw className="h-3.5 w-3.5" /> Tentar novamente
              </button>
            </div>
          )}
          {turn.answer && (
            <div className="prose prose-sm max-w-none text-foreground dark:prose-invert [&_a]:text-highlight [&_li]:my-1 [&_p]:my-2 [&_strong]:font-semibold">
              <ReactMarkdown>{turn.answer}</ReactMarkdown>
            </div>
          )}

          {!!turn.sources?.length && (
            <div className="mt-7 border-t border-border/70 pt-4">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <FileText className="h-4 w-4" /> Fontes consultadas
              </p>
              <div className="flex flex-wrap gap-2">
                {turn.sources.map((source) => (
                  <SourceItem key={`${source.kind}-${source.id}`} source={source} onMap={() => onMap(source)} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function SourceItem({ source, onMap }: { source: AiSource; onMap: () => void }) {
  const Icon = source.kind === "produto" ? Package : source.kind === "empresa" ? Building2 : FileText;
  const hasMap = source.latitude != null && source.longitude != null;
  return (
    <div className="flex min-w-0 max-w-full items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs">
      <Icon className="h-4 w-4 shrink-0 text-highlight" />
      <div className="min-w-0">
        <p className="max-w-[13rem] truncate font-medium text-foreground">{source.title}</p>
        {source.price != null && <p className="text-muted-foreground">{formatPrice(source.price, source.currency)}</p>}
      </div>
      {hasMap && (
        <button type="button" onClick={onMap} aria-label={`Ver ${source.title} no mapa`} className="ml-1 rounded-md p-1 text-highlight hover:bg-muted">
          <MapPin className="h-4 w-4" />
        </button>
      )}
      {source.kind === "produto" ? (
        <Link to="/produto/$id" params={{ id: source.id }} className="ml-1 shrink-0 font-semibold text-highlight hover:underline">Abrir</Link>
      ) : source.vendorId ? (
        <Link to="/empresa/$id" params={{ id: source.vendorId }} className="ml-1 shrink-0 font-semibold text-highlight hover:underline">Abrir</Link>
      ) : null}
    </div>
  );
}
