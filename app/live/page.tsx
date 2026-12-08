"use client";

import { CalendarDays, Clover, Radio, Ticket, Trophy, Volume2, VolumeX, Wifi, WifiOff, X } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { InnerShell } from "@/components/inner-shell";
import { useApp } from "@/components/app-provider";
import { LiveNextDraw } from "@/components/live-buy-modal";
import { api } from "@/lib/api";
import { t, tf, money, LOCALE } from "@/lib/i18n";
import { THEME_ID, theme } from "@/lib/theme";
import { siteRoom } from "@/lib/site-room";
import { openResilientStream } from "@/lib/sse-stream";
import { playWinnerMusic, speakBall, speakPrize, stopVoice, unlockVoice } from "@/lib/bingo-voice";
import { AzulLive, type AzulDrawInfo, type AzulPrizeState } from "@/components/azul-live";

type Card = number[][];
type ActiveCard = { id: string; ticketId: string; numbers: Card };
type CloseWinner = { ticketId?: string; playerName?: string; targetPrize?: string; minNumbersLeft?: number; missing?: number[]; missingNumbers?: number[]; linesCompleted?: number; fullTicket?: Card };
type Winner = { ticketId?: string; playerName?: string; name?: string; share?: number; prize?: number; prizeAmount?: number; value?: number; line?: number; jackpotShare?: number };
type WinnerNotice = { title: string; subtitle: string; winners: Winner[]; amount?: number; jackpotAmount?: number; jackpot?: boolean; split?: boolean; mine?: boolean };
type DrawSummary = { winners: Winner[]; nextDraws?: unknown[]; jackpotAmount?: number; jackpotWinners?: Winner[] };
type Prizes = { line1: number; line2: number; line3: number };
type PendingWinnerGroup = { timer: ReturnType<typeof setTimeout>; line: number; winners: Winner[]; lineValue: number; jackpotAmount: number };

const demoBalls = [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,78,79,80,81,82,83,84,85,86,87,88,89,90];
const demoCards: Card[] = [[[3,17,34,49,61],[8,21,0,53,70],[11,26,38,57,74]],[[2,18,33,47,65],[7,22,0,54,73],[12,29,39,58,77]]];
// Só no modo demonstração (NEXT_PUBLIC_SSE_DEMO_MODE=true): jogadores perto de ganhar.
const demoTopWinners: CloseWinner[] = [
  { ticketId: "t-088233", playerName: "Renato Silva", targetPrize: "line2", missingNumbers: [17] },
  { ticketId: "t-088234", playerName: "Bar da Maria", targetPrize: "line2", missingNumbers: [37, 55] },
  { ticketId: "t-088241", playerName: "Choperia e Zeca", targetPrize: "line2", missingNumbers: [77, 17] },
  { ticketId: "t-088244", playerName: "Recanto da Jão", targetPrize: "line2", missingNumbers: [37, 55, 77] },
  { ticketId: "t-088246", playerName: "Victor Monteiro", targetPrize: "line2", minNumbersLeft: 3 },
  { ticketId: "t-088231", playerName: "Canto da Bel", targetPrize: "line2", minNumbersLeft: 4 },
  { ticketId: "t-088228", playerName: "Pérola's Covil", targetPrize: "line2", minNumbersLeft: 4 },
  { ticketId: "t-088229", playerName: "Leandro Ramos", targetPrize: "line2", minNumbersLeft: 5 },
];
const SOUND_PREF_KEY = "bingo_live_sound";

export default function LivePage() {
  const { user, openAuth, seamless, seamlessError } = useApp();
  const demoMode = process.env.NEXT_PUBLIC_SSE_DEMO_MODE === "true";
  const [current, setCurrent] = useState(demoMode ? 11 : 0);
  const [balls, setBalls] = useState<number[]>(demoMode ? demoBalls : []);
  const [cards, setCards] = useState<ActiveCard[]>(demoMode ? demoCards.map((numbers,index)=>({id:`demo-${index}`,ticketId:`demo-${index}`,numbers})) : []);
  const [topWinners, setTopWinners] = useState<CloseWinner[]>(demoMode ? demoTopWinners : []);
  const [topWinnersStage, setTopWinnersStage] = useState(1);
  const [connected, setConnected] = useState(false);
  // Som (locução das bolas e dos prêmios, lib/bingo-voice.ts — mesma lógica do Loteria I).
  // O navegador só libera áudio após um toque, então começa desligado; se o jogador já
  // tinha ligado antes, religa no 1º toque na tela.
  const [soundOn, setSoundOn] = useState(false);
  const soundOnRef = useRef(false);
  const announcedPrizesRef = useRef(new Set<string>());
  useEffect(() => { soundOnRef.current = soundOn; if (!soundOn) stopVoice(); }, [soundOn]);
  useEffect(() => () => stopVoice(), []);
  useEffect(() => {
    let wanted = false;
    try { wanted = localStorage.getItem(SOUND_PREF_KEY) === "on"; } catch {}
    if (!wanted) return;
    const resume = () => { unlockVoice(); setSoundOn(true); };
    window.addEventListener("pointerdown", resume, { once: true });
    return () => window.removeEventListener("pointerdown", resume);
  }, []);
  function toggleSound() {
    const next = !soundOn;
    if (next) unlockVoice();
    setSoundOn(next);
    try { localStorage.setItem(SOUND_PREF_KEY, next ? "on" : "off"); } catch {}
  }
  const [showAllCards, setShowAllCards] = useState(false);
  const [jackpot, setJackpot] = useState(0);
  const [prizes, setPrizes] = useState<Prizes>({ line1: 0, line2: 0, line3: 0 });
  const [wonLines, setWonLines] = useState<number[]>([]);
  const [drawActive, setDrawActive] = useState(false);
  const [winnerNotice, setWinnerNotice] = useState<WinnerNotice | null>(null);
  const [summary, setSummary] = useState<DrawSummary | null>(null);
  const [connectionError, setConnectionError] = useState("");
  const [drawInfo, setDrawInfo] = useState<AzulDrawInfo>({ number: "", price: 0, time: "" });
  const mergeDrawInfo = (source: Record<string, any> | undefined) => {
    const next = extractDrawInfo(source);
    if (next.number || next.price || next.time) setDrawInfo(previous => ({ number: next.number || previous.number, price: next.price || previous.price, time: next.time || previous.time }));
  };
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const summaryDelayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeVisibleUntilRef = useRef(0);
  const cardsRef = useRef<ActiveCard[]>([]);
  const prizesRef = useRef<Prizes>({ line1: 0, line2: 0, line3: 0 });
  const currentDrawIdRef = useRef("");
  const currentBallRef = useRef(0);
  const finishedDrawIdsRef = useRef(new Set<string>());
  const pendingWinnerGroupsRef = useRef(new Map<string, PendingWinnerGroup>());
  const jackpotResultRef = useRef<{ amount: number; winners: Winner[] }>({ amount: 0, winners: [] });

  useEffect(() => { cardsRef.current = cards; }, [cards]);
  useEffect(() => { prizesRef.current = prizes; }, [prizes]);
  useEffect(() => () => {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    if (finishTimer.current) clearTimeout(finishTimer.current);
    if (summaryDelayTimer.current) clearTimeout(summaryDelayTimer.current);
    pendingWinnerGroupsRef.current.forEach(group => clearTimeout(group.timer));
    pendingWinnerGroupsRef.current.clear();
  }, []);

  function showWinner(notice: WinnerNotice, duration = 9000) {
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    setWinnerNotice(notice);
    noticeVisibleUntilRef.current = Date.now() + duration;
    noticeTimer.current = setTimeout(() => setWinnerNotice(null), duration);
  }
  function flushWinnerGroup(key: string) {
    const group = pendingWinnerGroupsRef.current.get(key);
    if (!group) return;
    pendingWinnerGroupsRef.current.delete(key);
    const winners = uniqueWinners(group.winners);
    const split = winners.length > 1;
    const ownIds = new Set(cardsRef.current.map(card => card.ticketId));
    const mine = winners.some(winner => ownIds.has(String(winner.ticketId || "").split("_")[0]));
    const names = group.line === 3 ? t("BINGO!") : tf("{n}ª LINHA!", { n: group.line });
    const prizeKey = `${key.split(":")[0]}:${group.line}`;
    if (soundOnRef.current && !announcedPrizesRef.current.has(prizeKey)) {
      announcedPrizesRef.current.add(prizeKey);
      speakPrize(group.line);
    }
    showWinner({
      title: mine ? t("VOCÊ GANHOU!") : names,
      subtitle: split ? t("PRÊMIO DIVIDIDO!") : mine ? tf("PARABÉNS! {names}", { names }) : t("TEMOS UM GANHADOR"),
      winners,
      amount: group.lineValue,
      jackpotAmount: group.jackpotAmount,
      jackpot: group.jackpotAmount > 0,
      split,
      mine
    }, group.jackpotAmount > 0 ? 12000 : 9000);
  }
  function queueLineWinner(data: any, line: number, lineValue: number) {
    const normalized = normalizeWinners(extractWinnerItems(data), { ...data, fallbackPrize: lineValue });
    const hasJackpot = Boolean(data.hasJackpot || data.jackpotWon);
    const eventJackpot = hasJackpot ? safeNumber(data.jackpotAmount) : 0;
    const winners = normalized.map(winner => ({
      ...winner,
      jackpotShare: hasJackpot ? safeNumber((winner as any).jackpotAmount) || eventJackpot / Math.max(1, normalized.length) : 0
    }));
    if (hasJackpot) recordJackpot(winners, eventJackpot);
    const key = `${currentDrawIdRef.current}:${currentBallRef.current}:${line}`;
    const previous = pendingWinnerGroupsRef.current.get(key);
    if (previous) clearTimeout(previous.timer);
    const group = {
      line,
      lineValue,
      winners: [...(previous?.winners || []), ...winners],
      jackpotAmount: safeNumber(previous?.jackpotAmount) + eventJackpot,
      timer: setTimeout(() => flushWinnerGroup(key), 450)
    };
    pendingWinnerGroupsRef.current.set(key, group);
  }
  function recordJackpot(winners: Winner[], amount: number, replace = false) {
    jackpotResultRef.current = {
      amount: replace ? amount : jackpotResultRef.current.amount + amount,
      winners: uniqueWinners([...(replace ? [] : jackpotResultRef.current.winners), ...winners])
    };
  }
  async function loadDrawValues(drawId?: string) {
    if (!drawId) return;
    try {
      const draw = await api<Record<string,any>>(`/bingo/draws/${drawId}`);
      if (currentDrawIdRef.current !== drawId) return;
      setPrizes(normalizePrizes(draw));
      mergeDrawInfo(draw);
      const amount=safeNumber(draw.jackpotAmount??draw.value_jackpot??draw.jackpot?.currentAmount??draw.jackpot?.baseAmount);
      if(amount>0)setJackpot(amount);
    } catch {}
  }

  useEffect(() => {
    if (!user?.access_token) return;
    const base = process.env.NEXT_PUBLIC_SSE_URL || process.env.NEXT_PUBLIC_API_URL;
    if (!base) { setConnectionError(t("Endereço SSE não configurado.")); return; }
    const storedToken = localStorage.getItem("bingo_token") || user.access_token;
    const token = storedToken.trim().replace(/^Bearer\s+/i, "").replace(/^["']|["']$/g, "");
    const pin = user.pinbingo !== null && user.pinbingo !== undefined ? String(user.pinbingo).trim().padStart(6, "0") : "";
    if (!pin && token.split(".").length !== 3) { setConnectionError(t("Autenticação inválida. Saia e entre novamente.")); return; }
    const url = new URL("/bingo/realtime-sse/stream", base);
    if (pin) url.searchParams.set("pin", pin); else url.searchParams.set("token", token);
    const roomId = siteRoom().roomId;
    if (roomId) url.searchParams.set("roomId", roomId);
    const handle = (event: MessageEvent) => {
      try {
        const payload = JSON.parse(event.data);
        const type = payload.type || event.type;
        const data = unwrapData(payload);
        if (type === "error") { setConnectionError(data.message || data.error || String(data)); stream.stop(); return; }
        // próximos sorteios mudaram: o botão "Comprar ticket" (LiveNextDraw) recarrega na hora
        if (type === "next_draws" || type === "draw_finish" || type === "draw_end") window.dispatchEvent(new Event("bingo:next-draws-refresh"));
        if (type === "snapshot") {
          const state = payload.state || data.state || {};
          const drawId = String(state.drawId || state.thisDraw?.id || "");
          currentDrawIdRef.current = drawId;
          if (!drawId) { setBalls([]); setCurrent(0); setTopWinners([]); setCards([]); setDrawInfo({ number: "", price: 0, time: "" }); }
          else mergeDrawInfo(state.thisDraw || state);
          const status = String(state.status || state.thisDraw?.status || "").toUpperCase();
          setDrawActive(Boolean(drawId && ["STARTED","IN_PROGRESS"].includes(status)));
          const received = normalizeBalls(state.balls);
          currentBallRef.current = received.at(-1) || 0;
          setBalls(received); setCurrent(currentBallRef.current);
          setTopWinners(state.topWinners || []);
          setTopWinnersStage(normalizeStage(state.topWinnersStage, state.lineWinners));
          setJackpot(normalizeJackpot(state));
          setPrizes(normalizePrizes(state));
          setWonLines((state.lineWinners||[]).map((item:any)=>normalizeLine(item.type??item.line??item.lineNumber)).filter(Boolean));
          const snapshotJackpotWinners = (state.lineWinners || []).filter((item: any) => item.hasJackpot);
          jackpotResultRef.current = {
            amount: snapshotJackpotWinners.reduce((sum: number, item: any) => sum + safeNumber(item.jackpotAmount), 0),
            winners: normalizeWinners(snapshotJackpotWinners, {})
          };
          if (!state.thisDraw) loadDrawValues(drawId);
        }
        if (type === "my_tickets") {
          const tickets = payload.tickets || data.tickets || [];
          const activeDrawId = currentDrawIdRef.current;
          const activeTickets = tickets.filter((ticket: { drawId?: string; status?: string }) => {
            const sameDraw = !activeDrawId || String(ticket.drawId || "") === activeDrawId;
            const status = String(ticket.status || "").toUpperCase();
            return sameDraw && !["COMPLETED","CANCELLED","CANCELED","REFUNDED"].includes(status);
          });
          setCards(activeTickets.flatMap((ticket: { id?: string; ticketId?: string; numbers?: { numbers: Card }[] },ticketIndex: number) =>
            (ticket.numbers || []).map((item,cardIndex) => ({
              id: `${ticket.id || ticket.ticketId || ticketIndex}-${cardIndex}`,
              ticketId: String(ticket.id || ticket.ticketId || ""),
              numbers: item.numbers
            }))
          ));
        }
        if (type === "draw_start") {
          const drawId = String(data.drawId ?? data.id ?? "");
          currentDrawIdRef.current = drawId;
          currentBallRef.current = 0;
          jackpotResultRef.current = { amount: 0, winners: [] };
          if (drawId) finishedDrawIdsRef.current.delete(drawId);
          setBalls([]); setCurrent(0); setTopWinners([]); setTopWinnersStage(1); setCards([]); setSummary(null); setWonLines([]); setDrawActive(true);
          setDrawInfo(extractDrawInfo(data));
          setPrizes(normalizePrizes(data));
          setJackpot(safeNumber(data.jackpotAmount ?? data.value_jackpot ?? data.jackpot?.currentAmount));
          loadDrawValues(drawId);
        }
        if (type === "new_ball") {
          const number = normalizeBall(data.number ?? data.ball ?? data.ballNumber);
          if (number) {
            if (number !== currentBallRef.current && soundOnRef.current) speakBall(number);
            currentBallRef.current = number;
            setCurrent(number);
            setBalls(previous => previous.includes(number) ? previous : [...previous, number]);
          }
        }
        if (type === "top_winners") {
          setTopWinners(data.items || data.topWinners || []);
          setTopWinnersStage(normalizeStage(data.stage));
        }
        if (type === "line_winner") {
          const line = detectLine(data);
          if(line)setWonLines(previous=>previous.includes(line)?previous:[...previous,line]);
          if (line < 3) setTopWinnersStage(line + 1);
          const lineValue = line === 1 ? prizesRef.current.line1 : line === 2 ? prizesRef.current.line2 : line === 3 ? prizesRef.current.line3 : 0;
          queueLineWinner(data, line, lineValue);
        }
        if (type === "jackpot_paid") {
          const winners = normalizeWinners(data.winners || [], data);
          const paidAmount = safeNumber(data.jackpotAmount ?? data.amount);
          recordJackpot(winners, paidAmount, true);
          const ownIds = new Set(cardsRef.current.map(card => card.ticketId));
          const mine = winners.some(winner => ownIds.has(String(winner.ticketId || "").split("_")[0]));
          if (soundOnRef.current) playWinnerMusic();
          showWinner({ title: mine ? t("VOCÊ GANHOU O JACKPOT!") : t("JACKPOT!"), subtitle: winners.length > 1 ? t("JACKPOT DIVIDIDO!") : mine ? t("PARABÉNS, O ACUMULADO É SEU!") : t("O ACUMULADO SAIU!"), winners, jackpotAmount: paidAmount, jackpot: true, split: winners.length > 1, mine }, 12000);
        }
        if (type === "jackpot_info") setJackpot(Number(data.currentAmount || 0) + Number(data.baseAmount || 0));
        if (type === "jackpot_trigger_update" || type === "jackpot_delayed") setJackpot(previous => safeNumber(data.jackpotAmount) || previous);
        if (type === "draw_finish" || type === "draw_end") {
          const drawId = String(data.drawId || currentDrawIdRef.current);
          if (drawId && finishedDrawIdsRef.current.has(drawId)) return;
          if (drawId) finishedDrawIdsRef.current.add(drawId);
          pendingWinnerGroupsRef.current.forEach((group, key) => { clearTimeout(group.timer); flushWinnerGroup(key); });
          setCards([]); setTopWinners([]); setDrawActive(false);
          const finalSummary = { winners: normalizeDrawWinners(data.winners || [], data), nextDraws: data.nextDraws || [], jackpotAmount: jackpotResultRef.current.amount, jackpotWinners: jackpotResultRef.current.winners };
          const showSummary = () => {
            setSummary(finalSummary);
            if (finishTimer.current) clearTimeout(finishTimer.current);
            finishTimer.current = setTimeout(() => setSummary(null), 15000);
          };
          const delay = Math.max(0, noticeVisibleUntilRef.current - Date.now() + 250);
          if (summaryDelayTimer.current) clearTimeout(summaryDelayTimer.current);
          if (delay) summaryDelayTimer.current = setTimeout(showSummary, delay); else showSummary();
        }
        if (type === "draw_cancel") { currentDrawIdRef.current = ""; currentBallRef.current = 0; jackpotResultRef.current = { amount: 0, winners: [] }; setDrawActive(false); setBalls([]); setCurrent(0); setCards([]); setTopWinners([]); setTopWinnersStage(1); }
      } catch { if (event.type === "error" && event.data) setConnectionError(String(event.data)); }
    };
    const stream = openResilientStream(url.toString(), {
      label: "SSE live",
      events: ["message","error","snapshot","my_tickets","new_ball","jackpot_info","jackpot_trigger_update","jackpot_delayed","jackpot_paid","draw_start","draw_finish","draw_end","draw_cancel","next_draws","top_winners","line_winner"],
      onMessage: handle,
      onOpen: () => { setConnected(true); setConnectionError(""); },
      onDrop: () => { setConnected(false); setConnectionError(value => value || t("Conexão rejeitada ou interrompida.")); },
    });
    return () => stream.stop();
    // só reconecta quando a credencial muda (não a cada atualização de saldo do usuário)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.access_token, user?.pinbingo]);

  const lastBalls = useMemo(() => balls.slice(-3).reverse(), [balls]);
  const ballSet = useMemo(() => new Set(balls), [balls]);
  // Próximo prêmio em jogo; as cartelas ordenam pelo que falta para ELE
  // (linha, duas linhas ou cartela cheia), como no Bingo Show.
  const nextLine = useMemo(() => [1, 2, 3].find(line => !wonLines.includes(line)) ?? 0, [wonLines]);
  const orderedCards = useMemo(() => {
    const stage = nextLine || 3;
    return [...cards]
      .map(card => ({ ...card, left: missingForStage(card.numbers, ballSet, stage) }))
      .sort((a, b) => a.left - b.left);
  }, [cards, ballSet, nextLine]);
  const orderedTopWinners = useMemo(() => normalizeTopWinners(topWinners, ballSet, topWinnersStage), [topWinners, ballSet, topWinnersStage]);
  const notices = <>
    {!user && seamless && <div className="live-login sse-error"><WifiOff /><p><b>{seamlessError ? t("Não foi possível entrar:") : t("Conectando sua sessão...")}</b> {seamlessError || ""}</p></div>}
    {!user && !seamless && <div className="live-login"><WifiOff /><p>{t("Entre para conectar suas cartelas e acompanhar o sorteio.")}</p><button onClick={() => openAuth("login")}>{t("Entrar")}</button></div>}
    {user && connectionError && <div className="live-login sse-error"><WifiOff /><p><b>{t("Falha na conexão:")}</b> {connectionError}</p></div>}
    {user && !connected && !demoMode && !connectionError && <div className="live-waiting panel"><div className="loader" /><h2>{t("Conectando ao sorteio...")}</h2></div>}
  </>;
  const connectionBadge = <div className={connected ? "connection on" : "connection"}>{connected ? <Wifi /> : <WifiOff />}{connected ? t("Conectado ao vivo") : user ? t("SSE desconectado") : t("Aguardando autenticação")}</div>;

  // Tema bingoshow: visual do tema "Bingo Show Azul" da TV (components/azul-live.tsx).
  if (THEME_ID === "bingoshow") {
    return <InnerShell live seamless={seamless}>
      <AzulLive
        current={current}
        balls={balls}
        jackpot={jackpot}
        prizes={prizes}
        states={{
          jackpot: prizeState(0, wonLines, drawActive) as AzulPrizeState,
          line1: prizeState(1, wonLines, drawActive) as AzulPrizeState,
          line2: prizeState(2, wonLines, drawActive) as AzulPrizeState,
          line3: prizeState(3, wonLines, drawActive) as AzulPrizeState,
        }}
        coupons={orderedTopWinners.map(({ item, left, key, missing }) => ({ key, ticketId: item.ticketId?.slice(-6) || "", player: item.playerName || t("Jogador"), target: prizeLabel(item.targetPrize), left, missing }))}
        cards={orderedCards.map(card => ({ id: card.id, numbers: card.numbers, left: card.left }))}
        nextLine={nextLine}
        onLogin={!user && !seamless ? () => openAuth("login") : undefined}
        drawInfo={drawInfo}
        muted={!soundOn}
        onToggleMute={toggleSound}
        drawActive={drawActive}
        idle={!drawActive && !demoMode}
        buyButton={<LiveNextDraw />}
        notices={notices}
      />
      {connectionBadge}
      {winnerNotice && <WinnerOverlay notice={winnerNotice} onClose={() => setWinnerNotice(null)} />}
      {summary && <SummaryOverlay summary={summary} onClose={() => setSummary(null)} />}
    </InnerShell>;
  }

  return <InnerShell live seamless={seamless}>
    <section className="live-title"><div><Radio /><h1>{t("Bingo")} <em>{t("ao vivo")}</em></h1></div><LiveNextDraw/><div className="live-tools"><LiveClock/><button onClick={toggleSound} aria-label={soundOn ? t("Desativar som") : t("Ativar som")} title={soundOn ? t("Desativar som") : t("Ativar som")}>{soundOn ? <Volume2 /> : <VolumeX />}</button></div></section>
    {notices}
    <section className={`live-board ${connected ? "connected-board" : "disconnected-board"} ${demoMode ? "demo-on" : "demo-off"}`}>
      <aside className="prizes panel"><div className={`jackpot-live ${prizeState(0,wonLines,drawActive)}`}><span>💰</span><small>{t("ACUMULADO")}</small><strong>{money(jackpot)}</strong></div>{[[t("PRÊMIO 1"),prizes.line1,1],[t("PRÊMIO 2"),prizes.line2,2],[t("PRÊMIO 3"),prizes.line3,3]].map(item => <div className={`prize-line ${prizeState(Number(item[2]),wonLines,drawActive)}`} key={item[0]}><small>{item[0]}</small><strong>{money(Number(item[1]))}</strong></div>)}<div className="info-squares"><span><Clover />{t("BOLAS")}<b>{balls.length}/90</b></span><span>{THEME_ID === "loteriai" ? <Trophy /> : "🏆 "}{t("TOTAL")}<b>{money(prizes.line1 + prizes.line2 + prizes.line3 + jackpot)}</b></span></div></aside>
      <section className="number-stage panel"><h2>{t("★ NÚMERO SORTEADO ★")}</h2><div className="mega-ball" key={THEME_ID === "loteriai" ? `ball-${current}` : undefined}><span>{current || "—"}</span></div><div className="next-numbers"><div><small>{t("ÚLTIMAS")}<br />{t("BOLAS")}</small>{lastBalls.map((number, index) => <b className={`ball ${["red","gold","purple"][index]}`} key={`${number}-${index}`}>{number}</b>)}</div></div><div className="balls-counter"><Clover/><span><b>{balls.length}</b> {t("bolas sorteadas de 90")}</span></div></section>
      <aside className="players panel"><div className="players-head"><b>{t("CUPOM")}</b><b>{t("JOGADOR")}</b><b>{t("PEDRAS QUE FALTAM")}</b></div>{orderedTopWinners.length ? orderedTopWinners.map(({item,left,key,missing}) => <div className="player-row" key={key}><b>{item.ticketId?.slice(-6) || "—"}</b><strong>{item.playerName || t("Jogador")}<small>{prizeLabel(item.targetPrize)}</small></strong><span>{missing.length ? missing.map(number => <i key={number}>{number}</i>) : <i>{left}</i>}</span></div>) : <div className="top-empty">{t("Aguardando jogadores próximos de ganhar...")}</div>}</aside>
      <section className="ball-history panel"><h2>{t("☘ NÚMEROS SORTEADOS ☘")}</h2><div>{Array.from({length:90},(_,index)=>index+1).map(number => <span className={ballSet.has(number) ? (number === current ? "current" : "drawn") : ""} key={number}>{number}</span>)}</div></section>
      {!orderedCards.length && THEME_ID === "loteriai" && <LivePromo onBuy={() => user ? location.assign("/draws") : openAuth("register")} />}
      {!!orderedCards.length && <section className="my-cards panel"><h2>{t("☘ MINHAS CARTELAS ☘")}</h2><div>{(showAllCards ? orderedCards : orderedCards.slice(0, 4)).map((card,index) => <BingoCard card={card.numbers} index={index} balls={ballSet} urgent={remaining(card.numbers,ballSet) <= 2} key={card.id} />)}</div>{orderedCards.length > 4 && <button type="button" className="my-cards-more" onClick={() => setShowAllCards(v => !v)}>{showAllCards ? t("Mostrar só as 4 principais") : tf("Ver todas as cartelas ({n})", { n: orderedCards.length })}</button>}</section>}
    </section>
    {connectionBadge}
    {winnerNotice && <WinnerOverlay notice={winnerNotice} onClose={() => setWinnerNotice(null)} />}
    {summary && <SummaryOverlay summary={summary} onClose={() => setSummary(null)} />}
  </InnerShell>;
}

function LiveClock() {
  const [clock, setClock] = useState<Date | null>(null);
  useEffect(() => {
    const update = () => setClock(new Date());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="live-date"><CalendarDays /><i><b>{clock ? clock.toLocaleDateString(LOCALE) : "—"}</b><small>{clock ? clock.toLocaleTimeString(LOCALE) : "--:--:--"}</small></i></span>;
}

const BingoCard = memo(function BingoCard({ card, index, balls, urgent }: { card: Card; index: number; balls: Set<number>; urgent?: boolean }) {
  return <article className={`bingo-card ${urgent ? "urgent-card" : ""}`}><strong>{t("CARTELA")} {String(index + 1).padStart(2,"0")}</strong>{card.flat().map((number,i) => <span className={number && balls.has(number) ? "marked" : ""} key={i}>{number || "★"}</span>)}</article>;
});

// Propaganda do canto vazio da tela ao vivo (só tema Loteria I), exibida
// enquanto o cliente não tem cartelas no sorteio. Animações em loop no CSS do tema.
function LivePromo({ onBuy }: { onBuy: () => void }) {
  return <aside className="live-promo panel" aria-label={t("Comprar tickets")}>
    <div className="live-promo-art"><i className="live-promo-lace" />{theme.logo && <img className="live-promo-logo" src={theme.logo} alt={theme.siteName} />}<i className="live-promo-clover" /></div>
    <div className="live-promo-copy">
      <div className="live-promo-balls">{[7,21,45,90].map((n,i) => <b className="ball" style={{"--i":i} as React.CSSProperties} key={n}>{n}</b>)}</div>
      <p>{t("Ainda não tem cartela?")}</p>
      <h3>{t("Sua sorte pode estar no próximo sorteio!")}</h3>
      <button className="btn btn-gold" onClick={onBuy}><Ticket />{t("Comprar tickets")}</button>
    </div>
    <i className="live-promo-coins" />
  </aside>;
}

function WinnerOverlay({ notice, onClose }: { notice: WinnerNotice; onClose: () => void }) {
  return <div className={`winner-overlay ${notice.jackpot ? "jackpot-win" : ""} ${notice.mine ? "my-win" : ""}`}><div className="coin-rain">{Array.from({length:24},(_,i)=><i style={{"--i":i} as React.CSSProperties} key={i}>●</i>)}</div><i className="winner-side-light left"/><i className="winner-side-light right"/><section><button onClick={onClose}><X /></button>{notice.split && <b className="split-badge">{t("DIVIDIDO!")}</b>}<p>{notice.subtitle}</p><h2>{notice.title}</h2>{notice.amount ? <strong className="won-amount">{money(notice.amount)}</strong> : null}{notice.jackpotAmount ? <strong className="won-jackpot">{t("+ JACKPOT")} {money(notice.jackpotAmount)}</strong> : null}<div>{notice.winners.map((winner,index) => <article key={`${winner.ticketId}-${index}`}><span>🏆</span><b>{winner.playerName || winner.name || tf("Ganhador {n}", { n: index + 1 })}</b><strong>{money(winnerAmount(winner, notice.amount))}</strong>{winner.jackpotShare ? <small>{t("+ Jackpot")} {money(winner.jackpotShare)}</small> : null}</article>)}</div><small>{t("Este aviso fechará automaticamente.")}</small></section></div>;
}

function SummaryOverlay({ summary, onClose }: { summary: DrawSummary; onClose: () => void }) {
  return <div className="winner-overlay summary-overlay"><i className="winner-side-light left"/><i className="winner-side-light right"/><section><button onClick={onClose}><X /></button><p>{t("SORTEIO ENCERRADO")}</p><h2>{t("Resumo de ganhadores")}</h2><div className="summary-winners">{[1,2,3].map(line => { const winners = summary.winners.filter(w => Number(w.line) === line); const split = winners.length > 1; return <article key={line}><span>{line === 3 ? t("BINGO") : tf("{n}ª LINHA", { n: line })}</span><b>{winners.length ? winners.map(w => w.playerName || t("Jogador")).join(", ") : t("Sem ganhador informado")}{split && <small className="summary-split">{t("DIVIDIDO")}</small>}</b><strong>{money(winners.reduce((sum,w)=>sum+Number(w.share ?? w.prize ?? 0),0))}</strong></article>; })}{safeNumber(summary.jackpotAmount) > 0 && <article className="summary-jackpot"><span>{t("JACKPOT")}</span><b>{summary.jackpotWinners?.map(winner => winner.playerName || winner.name || t("Jogador")).join(", ") || t("Jackpot pago")}</b><strong>{money(summary.jackpotAmount || 0)}</strong></article>}</div><small>{t("Este resumo fechará em 15 segundos. Você continuará na transmissão.")}</small></section></div>;
}

function safeNumber(value: unknown) { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : 0; }
// Número do sorteio, valor da cartela e hora (cards do topo da tela azul).
function extractDrawInfo(source: Record<string, any> | undefined): AzulDrawInfo {
  const draw = source?.thisDraw || source?.draw || source || {};
  const id = draw.incrementalId ?? draw.drawNumber ?? draw.number;
  const when = draw.scheduledAt ? new Date(draw.scheduledAt) : null;
  return {
    number: id !== undefined && id !== null && id !== "" ? String(id) : "",
    price: safeNumber(draw.ticketPrice ?? draw.price ?? draw.value_ticket),
    time: when && !Number.isNaN(when.getTime()) ? when.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }) : String(draw.scheduledAtTime || ""),
  };
}
function normalizePrizes(source: Record<string, any>): Prizes {
  const nested = source.thisDraw || source.draw || source.prizes || source;
  return {
    line1: safeNumber(nested.prizeLine1 ?? nested.prize1 ?? nested.value_prize1),
    line2: safeNumber(nested.prizeLine2 ?? nested.prize2 ?? nested.value_prize2),
    line3: safeNumber(nested.prizeLine3 ?? nested.prize3 ?? nested.value_prize3),
  };
}
function normalizeBall(value: unknown) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= 90 ? number : 0;
}
function normalizeBalls(value: unknown) {
  if (!Array.isArray(value)) return [];
  const unique = new Set<number>();
  value.forEach(item => {
    const number = normalizeBall(item);
    if (number) unique.add(number);
  });
  return [...unique];
}
function normalizeJackpot(source: Record<string, any>) {
  const info = source.jackpotInfo || source.jackpot || {};
  return safeNumber(source.jackpotAmount ?? info.totalAmount ?? (safeNumber(info.baseAmount) + safeNumber(info.currentAmount)));
}
function normalizeWinners(items: any[], parent: Record<string,any>): Winner[] {
  return items.map(item => ({
    ...item,
    ticketId: item.ticketId ?? item.ticket?.id,
    playerName: item.playerName ?? item.playername ?? item.winnerName ?? item.displayName ?? item.name ?? item.player?.name,
    line: safeNumber(item.line ?? parent.line ?? parent.lineNumber),
    share: safeNumber(item.share ?? item.prize ?? item.prizeAmount ?? item.prizeValue ?? item.value ?? item.amount ?? item.totalPrize ?? parent.share ?? parent.prizeAmount ?? parent.prizeValue ?? parent.prize ?? parent.value ?? parent.amount ?? parent.fallbackPrize)
  }));
}
function normalizeDrawWinners(items: any[], parent: Record<string,any>): Winner[] {
  return items.flatMap(group => {
    if (Array.isArray(group?.winners)) return normalizeWinners(group.winners, { ...parent, ...group });
    return normalizeWinners([group], parent);
  });
}
function winnerAmount(winner: Winner, fallback?: number) { return safeNumber(winner.share ?? winner.prize ?? winner.prizeAmount ?? winner.value ?? fallback); }
function uniqueWinners(winners: Winner[]) {
  const unique = new Map<string, Winner>();
  winners.forEach((winner, index) => unique.set(String(winner.ticketId || `${winner.playerName || winner.name}-${index}`), winner));
  return [...unique.values()];
}
function remaining(card: Card, balls: Set<number>) { return card.flat().filter(number => number > 0 && !balls.has(number)).length; }
function missingForStage(card: Card, balls: Set<number>, stage: number) {
  const rows = card.map(row => row.filter(number => number > 0 && !balls.has(number)).length).sort((a, b) => a - b);
  if (stage === 1) return rows[0] ?? 0;
  if (stage === 2) return (rows[0] ?? 0) + (rows[1] ?? 0);
  return rows.reduce((total, left) => total + left, 0);
}
function closeWinnerLeft(item: CloseWinner) {
  const value = Number(item.minNumbersLeft);
  if (Number.isFinite(value)) return value;
  return (item.missingNumbers || item.missing || []).length;
}
function prizeLabel(value: unknown) {
  const line = normalizeLine(value);
  return line === 1 ? t("1ª LINHA") : line === 2 ? t("2ª LINHA") : line === 3 ? t("BINGO") : "";
}
function normalizeTopWinners(items: CloseWinner[], balls: Set<number>, stage: number) {
  const occurrences = new Map<string, number>();
  return items.map((item, index) => {
    const ticketId = String(item.ticketId || "").trim();
    const cardKey = item.fullTicket?.flat().join("-") || `${item.playerName || "jogador"}-${index}`;
    const baseKey = `${ticketId || item.playerName || "jogador"}-${cardKey}`;
    const occurrence = occurrences.get(baseKey) || 0;
    occurrences.set(baseKey, occurrence + 1);
    const sourceMissing = normalizeBalls(item.missingNumbers || item.missing);
    const missing = sourceMissing.filter(number => !balls.has(number));
    const left = item.fullTicket?.length ? liveWinnerLeft(item, balls, stage) : sourceMissing.length ? missing.length : closeWinnerLeft(item);
    return { item, index, left, missing, completed: !item.fullTicket?.length && sourceMissing.length > 0 && missing.length === 0, key: `${baseKey}-${occurrence}` };
  })
    .filter(candidate => !candidate.completed)
    .sort((a, b) => a.left - b.left || a.index - b.index);
}
function liveWinnerLeft(item: CloseWinner, balls: Set<number>, stage: number) {
  if (!Array.isArray(item.fullTicket) || !item.fullTicket.length) return closeWinnerLeft(item);
  const rows = item.fullTicket.map(row => row.filter(number => number > 0 && !balls.has(number)).length).sort((a, b) => a - b);
  if (stage === 1) return rows[0] ?? closeWinnerLeft(item);
  if (stage === 2) return (rows[0] ?? 0) + (rows[1] ?? 0);
  return rows.reduce((total, left) => total + left, 0);
}
function normalizeStage(value: unknown, lineWinners: any[] = []) {
  const stage = normalizeLine(value);
  if (stage) return stage;
  const won = lineWinners.map(item => normalizeLine(item.type ?? item.line ?? item.lineNumber));
  return won.includes(2) ? 3 : won.includes(1) ? 2 : 1;
}
function normalizeLine(value: unknown) {
  const text = String(value ?? "").toLowerCase();
  if (text === "bingo" || text === "line3" || text === "linha3") return 3;
  if (text === "line2" || text === "linha2") return 2;
  if (text === "line1" || text === "linha1") return 1;
  if(text.includes("primeir"))return 1;
  if(text.includes("segund"))return 2;
  if(text.includes("terceir"))return 3;
  const digit = text.match(/[123]/)?.[0];
  return digit ? Number(digit) : safeNumber(value);
}
function detectLine(data:any){
  const direct=data.line??data.lineNumber??data.prizeLine??data.stage??data.lineIndex??data.winningLine??data.prizeNumber??data.type;
  const normalized=normalizeLine(direct);
  if(normalized)return normalized;
  for(const [key,value] of Object.entries(data||{})){
    if(/line|linha|prize|premio/i.test(key)){const found=normalizeLine(value);if(found)return found}
  }
  return 0;
}
function unwrapData(payload:any){let value=payload;for(let i=0;i<4&&value?.data&&typeof value.data==="object";i++)value=value.data;return value}
function prizeState(line:number,won:number[],active:boolean){if(!active)return "normal";if(line>0&&won.includes(line))return "prize-won";const stage=won.includes(2)?2:won.includes(1)?1:0;if(stage===0)return "prize-active";if(stage===1&&(line===2||line===0))return "prize-active";if(stage===2&&(line===3||line===0))return "prize-active";return "normal"}
function extractWinnerItems(data:any):any[]{
  const candidate=data.winners??data.lineWinners??data.players??data.items??data.winner;
  if(Array.isArray(candidate)&&candidate.length)return candidate;
  if(candidate&&typeof candidate==="object")return [candidate];
  if(data.playerName||data.name||data.ticketId)return [data];
  return [{playerName:t("Ganhador"),share:data.prize??data.prizeAmount??data.value??data.amount}];
}
