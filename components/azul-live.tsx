"use client";

// Tela /live no tema `bingoshow`, com o visual do tema "Bingo Show Azul" da TV
// (bingo-tv-marcola: features/bingo-show/components/azul/AzulDrawScreen).
// Prêmios à esquerda, palco claro com a bola grande no centro, quadro das 90
// bolas embaixo e cupons à direita. Só apresentação: os dados (SSE, prêmios,
// cupons, cartelas) continuam sendo montados em app/live/page.tsx.
//
// Diferente da TV, aqui não há limite de desempenho: as animações contínuas
// (raios, luzes, bolhas, brilhos) ficam ligadas, exceto com
// prefers-reduced-motion. CSS em app/themes/bingoshow-live.css.

import { Target, Volume2, VolumeX } from "lucide-react";
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { t, tf, money, LOCALE } from "@/lib/i18n";

const ART = "/assets/azul";

export type AzulPrizeState = "normal" | "prize-active" | "prize-won";
export type AzulCoupon = { key: string; ticketId: string; player: string; target: string; left: number; missing: number[] };
export type AzulCard = { id: string; numbers: number[][]; left: number };
export type AzulDrawInfo = { number: string; price: number; time: string };

export type AzulLiveProps = {
  current: number;
  balls: number[];
  jackpot: number;
  prizes: { line1: number; line2: number; line3: number };
  states: { jackpot: AzulPrizeState; line1: AzulPrizeState; line2: AzulPrizeState; line3: AzulPrizeState };
  coupons: AzulCoupon[];
  cards: AzulCard[];
  drawInfo: AzulDrawInfo;
  muted: boolean;
  onToggleMute: () => void;
  /** Sorteio iniciado (draw_start) — antes da 1ª bola mostra "VAI COMEÇAR!". */
  drawActive?: boolean;
  /** Sem sorteio em andamento (entre sorteios): a bola grande mostra a contagem. */
  idle?: boolean;
  /** Jogador não logado (fora do modo seamless): a bola convida a entrar. */
  onLogin?: () => void;
  /** Próximo prêmio em jogo (1 = linha, 2 = duas linhas, 3 = cartela cheia). */
  nextLine?: number;
  buyButton: ReactNode;
  notices: ReactNode;
};

// ─── Cabeçalho ──────────────────────────────────────────────────────────────

const BUBBLES = [
  { n: 15, x: "0px", y: 12, s: 44, d: 0 },
  { n: 42, x: "52px", y: 0, s: 52, d: 900 },
  { n: 63, x: "112px", y: 16, s: 44, d: 1800 },
  { n: 90, x: "164px", y: 4, s: 54, d: 2700 },
];

function AzulClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="az-info az-clock">
      <span className="az-info-label">{now ? now.toLocaleDateString(LOCALE) : "--/--/----"}</span>
      <span className="az-info-value">{now ? now.toLocaleTimeString(LOCALE) : "--:--:--"}</span>
    </div>
  );
}

const AzulHeader = memo(function AzulHeader({ drawInfo, muted, onToggleMute, buyButton }: Pick<AzulLiveProps, "drawInfo" | "muted" | "onToggleMute" | "buyButton">) {
  const info = [
    { label: t("SORTEIO"), value: drawInfo.number || "—" },
    { label: t("VALOR"), value: drawInfo.price ? money(drawInfo.price) : "—" },
    { label: t("HORA"), value: drawInfo.time || "—" },
  ];
  return (
    <header className="az-header">
      <div className="az-title">
        <span className="az-live-dot" aria-hidden="true" />
        <h1>{t("Bingo")} <em>{t("ao vivo")}</em></h1>
      </div>
      <div className="az-infos">
        <AzulClock />
        {info.map(item => (
          <div className="az-info" key={item.label}>
            <span className="az-info-label">{item.label}</span>
            <span className="az-info-value">{item.value}</span>
          </div>
        ))}
      </div>
      <div className="az-buy">{buyButton}</div>
      <div className="az-header-right">
        <div className="az-bubbles" aria-hidden="true">
          {BUBBLES.map(b => (
            <span key={b.n} className="az-bubble" style={{ left: b.x, top: b.y, "--s": `${b.s}px`, "--d": `${b.d}ms` } as CSSProperties}>{b.n}</span>
          ))}
        </div>
        <button type="button" className="az-sound" onClick={onToggleMute} aria-label={muted ? t("Ligar som") : t("Desligar som")}>
          {muted ? <VolumeX /> : <Volume2 />}
        </button>
      </div>
    </header>
  );
});

// ─── Prêmios ────────────────────────────────────────────────────────────────

function PrizeRow({ label, amount, state }: { label: string; amount: number; state: AzulPrizeState }) {
  const cls = state === "prize-active" ? "az-prize az-prize-active" : state === "prize-won" ? "az-prize az-prize-done" : "az-prize";
  const status = state === "prize-won" ? `✓ ${t("CONCLUÍDA")}` : state === "prize-active" ? t("EM DISPUTA") : t("AGUARDANDO");
  return (
    <div className={cls}>
      <div className="az-prize-label">
        <span className="az-prize-tag">{label}</span>
        <span className="az-prize-status">{status}</span>
      </div>
      <div className="az-prize-value">{money(amount)}</div>
    </div>
  );
}

const AzulPrizes = memo(function AzulPrizes({ jackpot, prizes, states, count }: Pick<AzulLiveProps, "jackpot" | "prizes" | "states"> & { count: number }) {
  return (
    <aside className="az-prizes">
      <div className={`az-jackpot ${states.jackpot === "prize-active" ? "az-jackpot-live" : ""}`}>
        <img className="az-trophy" src={`${ART}/trofeu.webp`} alt="" />
        <span className="az-shine" aria-hidden="true" />
        <div className="az-jackpot-text">
          <span className="az-jackpot-label">{t("PRÊMIO")}</span>
          <span className="az-jackpot-label">{t("ACUMULADO")}</span>
          <span key={jackpot} className="az-jackpot-value">{money(jackpot)}</span>
        </div>
      </div>
      <PrizeRow label={t("LINHA")} amount={prizes.line1} state={states.line1} />
      <PrizeRow label={t("2 LINHAS")} amount={prizes.line2} state={states.line2} />
      <PrizeRow label={t("CARTELA CHEIA")} amount={prizes.line3} state={states.line3} />
      <div className="az-mini">
        <div className="az-mini-card"><span>{t("BOLAS")}</span><b>{count}/90</b></div>
        <div className="az-mini-card"><span>{t("TOTAL EM PRÊMIOS")}</span><b>{money(prizes.line1 + prizes.line2 + prizes.line3 + jackpot)}</b></div>
      </div>
    </aside>
  );
});

// ─── Contagem até o próximo sorteio (bola grande sem bola) ─────────────────

// Depois do horário, segura o mesmo sorteio por até 3 min ("VAI COMEÇAR!")
// enquanto a 1ª bola não chega — a API já tira os sorteios passados da lista.
const HOLD_AFTER_START_MS = 3 * 60_000;

/** Horário (ms) do próximo sorteio da sala, via /api/next-draws (a mesma rota
 * do botão "Comprar ticket"). Recarrega a cada 30 s e no evento
 * "bingo:next-draws-refresh" que a página dispara com o SSE. */
function useNextDrawAt(now: number): number | null {
  const [times, setTimes] = useState<number[]>([]);
  const held = useRef<number | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () => fetch("/api/next-draws", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : []))
      .then((list: { scheduledAt?: string }[]) => {
        if (!alive || !Array.isArray(list)) return;
        setTimes(list.map(d => new Date(d.scheduledAt || "").getTime()).filter(n => Number.isFinite(n)).sort((a, b) => a - b));
      })
      .catch(() => {});
    load();
    const timer = window.setInterval(load, 30_000);
    window.addEventListener("bingo:next-draws-refresh", load);
    return () => { alive = false; window.clearInterval(timer); window.removeEventListener("bingo:next-draws-refresh", load); };
  }, []);
  // O mais cedo ainda "valendo" (futuro ou que começou há < 3 min). Quando a API
  // tira o que já passou, o ref segura esse horário até expirar a janela.
  const candidate = times.find(ms => ms > now - HOLD_AFTER_START_MS) ?? null;
  const expired = held.current !== null && held.current <= now - HOLD_AFTER_START_MS;
  if (candidate !== null && (held.current === null || expired || candidate < held.current)) held.current = candidate;
  else if (expired) held.current = null;
  return held.current;
}

/** Relógio da contagem (4×/s para o segundo virar na hora certa). */
function useNow(enabled: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!enabled) return;
    const tick = () => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return now;
}

function fmtLeft(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

/** Conteúdo da bola grande quando ainda não saiu bola. */
function BallCountdown({ left, starting }: { left: number | null; starting: boolean }) {
  if (starting || (left !== null && left <= 0)) {
    return <span className="az-cd az-cd-go"><b>{t("VAI")}</b><b>{t("COMEÇAR!")}</b></span>;
  }
  if (left === null) {
    return <span className="az-ball-idle az-ball-none"><small>{t("Aguardando")}</small><b>{t("PRÓXIMO SORTEIO")}</b></span>;
  }
  if (left <= 10) {
    // key = segundo: cada número entra com o "soco" da animação
    return <span className="az-cd az-cd-final" aria-live="assertive"><small>{t("COMEÇA EM")}</small><b key={left}>{left}</b></span>;
  }
  const text = fmtLeft(left);
  return (
    <span className={`az-cd ${text.length > 5 ? "az-cd-long" : ""}`} aria-label={`${t("Próximo sorteio em")} ${text}`}>
      <small>{t("PRÓXIMO SORTEIO")}</small>
      <b>{text.split("").map((ch, i) => <i key={`${i}-${ch}`} className={ch === ":" ? "az-cd-sep" : "az-cd-digit"}>{ch}</i>)}</b>
    </span>
  );
}

// ─── Palco ──────────────────────────────────────────────────────────────────

const LAST_TONES = ["az-g-gold", "az-g-blue", "az-g-red"];
// Arco de luzes em volta da bola: aberto embaixo, onde fica a faixa.
const LIGHTS = Array.from({ length: 23 }, (_, i) => -132 + i * 12);

const AzulStage = memo(function AzulStage({ current, lastBalls, count, drawActive, idle, onLogin }: { current: number; lastBalls: number[]; count: number; drawActive: boolean; idle: boolean; onLogin?: () => void }) {
  const hasBall = current > 0;
  // Contagem: sem bola na tela, ou entre sorteios (o último terminou e a
  // página ainda mostra a última bola dele).
  const counting = !hasBall || idle;
  const now = useNow(counting);
  const nextAt = useNextDrawAt(now);
  const left = counting && nextAt !== null ? Math.ceil((nextAt - now) / 1000) : null;
  const starting = counting && ((drawActive && !hasBall) || (left !== null && left <= 0));
  const final = counting && !starting && left !== null && left <= 10;
  const showBall = hasBall && !idle;
  const arenaMode = starting ? "az-arena-go" : final ? "az-arena-final" : counting && left !== null ? "az-arena-wait" : "";
  return (
    <section className="az-stage">
      <div className="az-rays" aria-hidden="true" />
      <div className="az-stage-sparkles" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <div className="az-stage-title"><span className="az-star">★</span>{t("BOLAS SORTEADAS")}<span className="az-star">★</span></div>
      <div className="az-last">
        <div className="az-last-label">{t("ÚLTIMAS")}<br />{t("BOLAS")}</div>
        <div className="az-last-balls">
          {lastBalls.map((n, i) => (
            <span key={n} className={`az-gball ${LAST_TONES[i % LAST_TONES.length]} ${i === 0 ? "az-gball-enter" : ""}`}>{n}</span>
          ))}
        </div>
      </div>

      <img className="az-cards-art" src={`${ART}/cartelas.webp`} alt="" />
      <div className={`az-arena ${arenaMode}`}>
        <div className="az-glow" />
        {final && <div key={`flash-${left}`} className="az-final-flash" aria-hidden="true" />}
        <div className="az-halo" />
        <div className="az-lights" aria-hidden="true">
          {LIGHTS.map((a, i) => (
            <span key={a} className={`az-light ${i % 2 ? "az-light-gold" : ""}`} style={{ "--a": `${a}deg`, "--i": i } as CSSProperties} />
          ))}
        </div>
        <div className="az-halo-spin" />
        <div key={showBall ? current : "none"} className={`az-big-ball ${showBall ? "az-ball-pop" : ""}`}>
          <div className="az-big-inner">{showBall ? <span className="az-big-number">{current}</span> : onLogin ? (
            <button type="button" className="az-ball-idle az-ball-login" onClick={onLogin}><b>{t("Faça login")}</b><small>{t("para assistir ao vivo")}</small></button>
          ) : <BallCountdown left={left} starting={starting} />}</div>
        </div>
        {showBall && <div key={`burst-${current}`} className="az-burst" aria-hidden="true" />}
      </div>
      <img className="az-globe-art" src={`${ART}/globo.webp`} alt="" />

      <div className="az-count">
        <span key={hasBall ? current : "none"} className="az-count-ball">{hasBall ? current : "★"}</span>
        <span className="az-count-text">{t("BOLA SORTEADA")}<span className="az-count-progress">{count}/90</span></span>
      </div>
    </section>
  );
});

// ─── Quadro das 90 bolas ────────────────────────────────────────────────────

const NUMBERS = Array.from({ length: 90 }, (_, i) => i + 1);

// Bolas sorteadas mescladas em vermelho (ímpar) e azul (par); a atual fica amarela.
// Pela paridade a cor de cada número é fixa, não muda durante o sorteio.
function drawnTone(n: number) {
  return n % 2 ? "az-cell-red" : "az-cell-blue";
}

const AzulBoard = memo(function AzulBoard({ balls, current }: { balls: number[]; current: number }) {
  const drawn = new Set(balls);
  return (
    <section className="az-board">
      <div className="az-board-title"><span className="az-board-star">★</span>{t("ÚLTIMAS BOLAS SORTEADAS")}<span className="az-board-star">★</span></div>
      <div className="az-grid">
        {NUMBERS.map(n => {
          const tone = n === current ? "az-cell-current" : drawn.has(n) ? drawnTone(n) : "";
          return <span key={n} className={`az-cell ${tone}`}>{n}</span>;
        })}
      </div>
    </section>
  );
}, (a, b) => a.current === b.current && a.balls.length === b.balls.length && a.balls[a.balls.length - 1] === b.balls[b.balls.length - 1]);

// ─── Cupons ─────────────────────────────────────────────────────────────────

const AzulCoupons = memo(function AzulCoupons({ coupons }: { coupons: AzulCoupon[] }) {
  return (
    <aside className="az-coupons">
      <div className="az-coupons-head"><span>{t("CARTELA")}</span><span>{t("JOGADOR")}</span><span>{t("FALTAM")}</span></div>
      <div className="az-coupons-list">
        {coupons.length ? coupons.map((c, i) => (
          <div key={c.key} className={`az-coupon ${c.left === 1 ? "az-coupon-critical" : c.left === 2 ? "az-coupon-near" : ""}`} style={{ "--i": i } as CSSProperties}>
            <b className="az-coupon-id">{c.ticketId || "—"}</b>
            <span className="az-coupon-player">{c.player}{c.target && <small>{c.target}</small>}</span>
            <span className="az-coupon-missing">
              {c.missing.length ? c.missing.slice(0, 5).map(n => <i key={n}>{n}</i>) : <i className="az-coupon-left">{c.left}</i>}
            </span>
          </div>
        )) : <div className="az-coupons-empty"><img src={`${ART}/cartelas.webp`} alt="" /><p>{t("Aguardando jogadores próximos de ganhar...")}</p></div>}
      </div>
    </aside>
  );
});

// ─── Minhas cartelas ────────────────────────────────────────────────────────

const PRIZE_PHRASE = ["", "DA LINHA", "DAS DUAS LINHAS", "DA CARTELA CHEIA"];

function AzulMyCards({ cards, balls, current, nextLine }: { cards: AzulCard[]; balls: Set<number>; current: number; nextLine?: number }) {
  const [showAll, setShowAll] = useState(false);
  if (!cards.length) return null;
  const visible = showAll ? cards : cards.slice(0, 4);
  // Aviso: quanto falta para o próximo prêmio na melhor cartela (lista já vem ordenada).
  const bestLeft = cards[0]?.left ?? null;
  let alert = t("BOA SORTE!");
  if (bestLeft !== null && balls.size > 0 && nextLine && nextLine >= 1 && nextLine <= 3) {
    const phrase = t(PRIZE_PHRASE[nextLine]);
    alert = bestLeft === 0
      ? t("VOCÊ COMPLETOU! AGUARDE A CONFIRMAÇÃO")
      : bestLeft === 1
        ? tf("FALTA 1 NÚMERO {prize}!", { prize: phrase })
        : tf("FALTAM {n} NÚMEROS {prize}!", { n: bestLeft, prize: phrase });
  }
  const hot = bestLeft !== null && bestLeft <= 1 && balls.size > 0;
  return (
    <section className="az-mycards">
      <div className="az-board-title"><span className="az-board-star">★</span>{t("MINHAS CARTELAS")}<span className="az-board-star">★</span></div>
      <div className={`az-mycards-alert ${hot ? "az-mycards-alert-hot" : ""}`}>
        <Target />
        <b>{alert}</b>
        <em>{tf("{n} ATIVOS", { n: cards.length })}</em>
      </div>
      <div className="az-mycards-grid">
        {visible.map((card, index) => (
          <article key={card.id} className={`az-ticket ${card.left <= 2 ? "az-ticket-urgent" : ""}`}>
            <header><b>{t("CARTELA")} {String(index + 1).padStart(2, "0")}</b><span>{card.left ? `${t("FALTAM")} ${card.left}` : t("COMPLETA!")}</span></header>
            <div className="az-ticket-grid">
              {card.numbers.flat().map((n, i) => <span key={i} className={!n ? "az-free" : n === current ? "az-hit az-hit-current" : balls.has(n) ? "az-hit" : ""}>{n || "★"}</span>)}
            </div>
          </article>
        ))}
      </div>
      {cards.length > 4 && <button type="button" className="az-more" onClick={() => setShowAll(v => !v)}>{showAll ? t("Mostrar só as 4 principais") : `${t("Ver todas as cartelas")} (${cards.length})`}</button>}
    </section>
  );
}

// ─── Tela ───────────────────────────────────────────────────────────────────

export function AzulLive(props: AzulLiveProps) {
  const { current, balls } = props;
  const lastBalls = (current && balls[balls.length - 1] === current ? balls.slice(0, -1) : balls).slice(-3).reverse();
  const ballSet = new Set(balls);
  return (
    <div className="azul-live">
      <AzulHeader drawInfo={props.drawInfo} muted={props.muted} onToggleMute={props.onToggleMute} buyButton={props.buyButton} />
      {props.notices}
      <div className="az-body">
        <AzulPrizes jackpot={props.jackpot} prizes={props.prizes} states={props.states} count={balls.length} />
        <AzulStage current={current} lastBalls={lastBalls} count={balls.length} drawActive={Boolean(props.drawActive)} idle={Boolean(props.idle)} onLogin={props.onLogin} />
        <AzulCoupons coupons={props.coupons} />
        <AzulBoard balls={balls} current={current} />
        <AzulMyCards cards={props.cards} balls={ballSet} current={current} nextLine={props.nextLine} />
      </div>
    </div>
  );
}
