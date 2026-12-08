"use client";

// Próximos sorteios da sala, compartilhados por todos os componentes da página
// (lista da home, card de prêmio, /draws, botão "Comprar ticket" do ao vivo).
// Mesma lógica do site Loteria I (lib/use-home-data.ts):
//   - relê /api/next-draws a cada 5 min e no evento "bingo:next-draws-refresh"
//     (o /live dispara quando o SSE avisa next_draws / draw_finish);
//   - filtra pelo relógio a cada segundo: sorteio cujo horário passou some na
//     hora e o próximo da lista entra no lugar;
//   - quando sobram menos sorteios do que a tela precisa, recarrega sozinho.
// Diferente do Loteria I, a rota continua dinâmica (sala escolhida pelo
// domínio em lib/site-room.ts); quem segura a carga é o cache de 30 s do
// backend (Redis bingo:next_draws:room:<id>).

import { useEffect, useRef, useState } from "react";
import type { Draw } from "./types";
import { t } from "./i18n";

const REFRESH_MS = 5 * 60_000;
const STALE_MS = 30_000;

type Store = { draws: Draw[]; loading: boolean; error: string };
let store: Store = { draws: [], loading: true, error: "" };
const listeners = new Set<() => void>();
let inflight: Promise<void> | null = null;
let lastLoad = 0;
let timer: number | null = null;

function emit() { listeners.forEach(listener => listener()); }

/** Busca de novo (uma só por vez, mesmo que vários componentes peçam). */
export function reloadNextDraws(): Promise<void> {
  if (inflight) return inflight;
  inflight = fetch("/api/next-draws", { cache: "no-store" })
    .then(async response => {
      const body = await response.json();
      if (!response.ok) throw new Error(body?.message || "upstream");
      store = { draws: Array.isArray(body) ? body : [], loading: false, error: "" };
    })
    .catch(err => {
      // erro com lista já carregada: mantém a lista (o relógio continua filtrando)
      store = store.draws.length
        ? { ...store, loading: false }
        : { draws: [], loading: false, error: err instanceof Error && err.message !== "upstream" ? err.message : t("Falha ao carregar sorteios.") };
    })
    .finally(() => { inflight = null; lastLoad = Date.now(); emit(); });
  return inflight;
}

/** Relógio que atualiza a cada `ms`. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return now;
}

/**
 * Próximos sorteios futuros, em ordem de horário.
 * @param min quantos a tela mostra: se a contagem cair abaixo disso, recarrega.
 */
export function useNextDraws(min = 1) {
  const [, rerender] = useState(0);
  const now = useNow();

  useEffect(() => {
    const listener = () => rerender(n => n + 1);
    listeners.add(listener);
    if (!lastLoad || Date.now() - lastLoad > STALE_MS) reloadNextDraws();
    else listener();
    if (timer === null) timer = window.setInterval(reloadNextDraws, REFRESH_MS);
    const onRefresh = () => { reloadNextDraws(); };
    window.addEventListener("bingo:next-draws-refresh", onRefresh);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("bingo:next-draws-refresh", onRefresh);
      if (!listeners.size && timer !== null) { window.clearInterval(timer); timer = null; }
    };
  }, []);

  const upcoming = store.draws
    .filter(draw => new Date(draw.scheduledAt).getTime() > now)
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());

  // recarrega (uma vez por queda) quando a lista fica curta
  const last = useRef(upcoming.length);
  useEffect(() => {
    if (!store.loading && upcoming.length < last.current && upcoming.length < min) reloadNextDraws();
    last.current = upcoming.length;
  }, [upcoming.length, min]);

  return { upcoming, loading: store.loading, error: store.error, reload: reloadNextDraws, now };
}
