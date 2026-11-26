// Conexão SSE resiliente para /live e /livepos.
//
// O EventSource do navegador só tenta de novo sozinho em quedas de rede; se o
// servidor fecha/recusa a conexão (readyState=CLOSED) ele desiste para sempre e
// a tela fica parada até um reload manual. Aqui:
// - uma única conexão por vez (a anterior é sempre fechada antes de abrir outra);
// - reconexão com backoff exponencial 1s → 30s (mesma regra da TV);
// - reconecta na hora ao voltar para a aba ou quando a rede volta;
// - o estado é reconciliado pelo `snapshot` que o backend manda a cada conexão
//   (o handler de eventos da página não muda);
// - `stop()` encerra tudo (desmontagem ou erro declarado pelo servidor).
// Contratos dos eventos SSE não mudam: nomes e payloads são repassados como vêm.

const DEV = process.env.NODE_ENV !== "production";
const MAX_DELAY = 30_000;

export type ResilientStream = { stop: () => void };

type Options = {
  events: string[];
  onMessage: (event: MessageEvent) => void;
  onOpen?: () => void;
  onDrop?: () => void;
  label?: string;
};

export function openResilientStream(url: string, { events, onMessage, onOpen, onDrop, label = "SSE" }: Options): ResilientStream {
  let source: EventSource | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;
  let stopped = false;
  const log = (...args: unknown[]) => { if (DEV) console.info(`[${label}]`, ...args); };

  const clearRetry = () => { if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; } };

  const scheduleReconnect = () => {
    if (stopped || retryTimer) return;
    const delay = Math.min(MAX_DELAY, 1000 * 2 ** attempt);
    attempt += 1;
    log(`conexão fechada; nova tentativa em ${delay / 1000}s (#${attempt})`);
    retryTimer = setTimeout(() => { retryTimer = null; connect(); }, delay);
  };

  function connect() {
    if (stopped) return;
    clearRetry();
    source?.close();
    const es = new EventSource(url);
    source = es;
    es.onopen = () => { attempt = 0; log("conectado"); onOpen?.(); };
    es.onerror = () => {
      if (source !== es) return;
      onDrop?.();
      // CONNECTING = o próprio navegador vai tentar de novo; CLOSED = desistiu, então reconectamos nós.
      if (es.readyState === EventSource.CLOSED) { es.close(); scheduleReconnect(); }
    };
    if (DEV) es.addEventListener("ping", () => log("ping"));
    events.forEach(name => es.addEventListener(name, onMessage));
  }

  const reviveIfDead = () => {
    if (stopped) return;
    if (!source || source.readyState === EventSource.CLOSED) { attempt = 0; connect(); }
  };
  const onVisibility = () => { if (document.visibilityState === "visible") reviveIfDead(); };

  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", reviveIfDead);
  connect();

  return {
    stop() {
      stopped = true;
      clearRetry();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", reviveIfDead);
      source?.close();
      source = null;
    },
  };
}
