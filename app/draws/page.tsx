"use client";

import { CalendarSearch, Filter, Radio, X } from "lucide-react";
import { useState } from "react";
import { InnerShell } from "@/components/inner-shell";
import { DrawBuyCard } from "@/components/draw-buy-card";
import { useNextDraws } from "@/lib/use-next-draws";
import type { Draw } from "@/lib/types";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-provider";
import { t, tf } from "@/lib/i18n";

export default function DrawsPage() {
  // Lista compartilhada (lib/use-next-draws.ts): relê a cada 5 min e quando o
  // SSE avisa; sorteio cujo horário passou some na hora (relógio de 1 s).
  const { upcoming, loading, error: loadError } = useNextDraws(1);
  const [date, setDate] = useState("");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [purchasedCards, setPurchasedCards] = useState<number[][][]>([]);
  const { user, openAuth } = useApp();
  const shown = date ? upcoming.filter(d => d.scheduledAt.startsWith(date)) : upcoming;
  async function buy(draw: Draw) {
    if (!user) return openAuth("login");
    const quantity = quantities[draw.id] || 1;
    setBusy(draw.id); setMessage("");
    try {
      const response = await api<unknown>(`/bingo/draws/${draw.id}/tickets`, { method: "POST", body: JSON.stringify({ quantity }) });
      setPurchasedCards(extractCards(response));
      setMessage(tf("{n} ticket(s) comprado(s) com sucesso!", { n: quantity }));
    }
    catch (e) { setMessage(e instanceof Error ? e.message : t("Falha na compra.")); }
    finally { setBusy(""); }
  }
  return <InnerShell><section className="inner-hero"><p className="eyebrow"><CalendarSearch /> {t("AGENDA DA SORTE")}</p><h1>{t("Próximos")} <em>{t("sorteios")}</em></h1><p>{t("Escolha a melhor rodada e garanta suas cartelas.")}</p></section>
    <section className="search-bar panel"><Filter /><label>{t("Pesquisar por data")}<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>{date && <button onClick={() => setDate("")}>{t("Limpar filtro")}</button>}</section>
    {message && <div className="notice">{message}</div>}
    {loading && <div className="empty"><div className="loader" />{t("Buscando sorteios reais...")}</div>}
    {loadError && <div className="empty error-state"><h2>{t("API indisponível")}</h2><p>{loadError}</p></div>}
    <section className="cards-grid">{!loading && !loadError && shown.map((draw, i) => <DrawBuyCard key={draw.id} draw={draw} index={i} quantity={quantities[draw.id] || 1} onQuantity={value => setQuantities(q => ({ ...q, [draw.id]: value }))} busy={busy === draw.id} onBuy={() => buy(draw)} />)}</section>
    {!loading && !loadError && !shown.length && <div className="empty">{t("Nenhum sorteio futuro encontrado nesta data.")}</div>}
    {!!purchasedCards.length && <div className="modal-backdrop"><section className="purchase-modal panel"><button className="modal-close" onClick={() => setPurchasedCards([])}><X /></button><p className="eyebrow">{t("COMPRA CONFIRMADA")}</p><h2>{t("Suas cartelas")}</h2><p>{t("Boa sorte! Acompanhe seus números ao vivo.")}</p><div className="purchased-grid">{purchasedCards.map((card,index) => <article className="bingo-card" key={index}><strong>{t("CARTELA")} {String(index+1).padStart(2,"0")}</strong>{card.flat().map((number,i)=><span key={i}>{number || "★"}</span>)}</article>)}</div><div className="modal-actions"><button className="btn btn-ghost" onClick={() => setPurchasedCards([])}>{t("Fechar")}</button><button className="btn btn-gold" onClick={() => location.assign("/live")}><Radio />{t("Ir para o ao vivo")}</button></div></section></div>}
  </InnerShell>;
}

function extractCards(response: unknown): number[][][] {
  const source = response as { tickets?: unknown[]; items?: unknown[]; numbers?: unknown[] };
  const tickets = Array.isArray(response) ? response : source?.tickets || source?.items || [source];
  return tickets.flatMap((ticket: unknown) => {
    const value = ticket as { numbers?: unknown[] };
    if (!Array.isArray(value?.numbers)) return [];
    return value.numbers.flatMap(item => {
      if (Array.isArray(item) && Array.isArray(item[0])) return [item as number[][]];
      const wrapped = item as { numbers?: number[][] };
      return Array.isArray(wrapped?.numbers) ? [wrapped.numbers] : [];
    });
  });
}
