"use client";

import { ChevronLeft, ChevronRight, Search, Ticket } from "lucide-react";
import { useEffect, useState } from "react";
import { InnerShell } from "@/components/inner-shell";
import { api } from "@/lib/api";
import { useApp } from "@/components/app-provider";
import { t, tf, money, LOCALE } from "@/lib/i18n";
import { theme } from "@/lib/theme";

type TicketItem = { id: string; incrementalId: number; drawId?: string; createdAt: string; totalValue: number; status: string; statuswin?: boolean; totalprize?: number | string; room?: { name: string }; draw?: { scheduledAt: string }; numbers?: { numbers: number[][] }[] };
// A rota my-tickets-pos só traz o drawId: número, data e sala vêm de /bingo/draws/:id.
type DrawInfo = { number?: number | string; scheduledAt?: string; room?: string };

const STATUS: Record<string, [string, string]> = {
  PENDING: ["Aguardando sorteio", "st-pending"],
  OPEN: ["Aguardando sorteio", "st-pending"],
  COMPLETED: ["Finalizado", "st-done"],
  FINISHED: ["Finalizado", "st-done"],
  CANCELLED: ["Cancelado", "st-cancel"],
  CANCELED: ["Cancelado", "st-cancel"],
  CANCEL: ["Cancelado", "st-cancel"],
  REFUNDED: ["Estornado", "st-cancel"],
};
function ticketStatus(item: TicketItem): [string, string] {
  if (item.statuswin) return ["Premiado!", "st-win"];
  const key = String(item.status || "").toUpperCase();
  return STATUS[key] || [item.status || "—", "st-done"];
}

export default function TicketsPage() {
  const { user, openAuth } = useApp();
  const [items, setItems] = useState<TicketItem[]>([]);
  const [page, setPage] = useState(1); const [total, setTotal] = useState(0); const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [startDate, setStart] = useState(""); const [endDate, setEnd] = useState("");
  async function load() {
    if (!user) return;
    setLoading(true); setLoadError("");
    const q = new URLSearchParams({ page: String(page), limit: "10" });
    if (startDate) q.set("startDate", new Date(`${startDate}T00:00:00`).toISOString());
    if (endDate) q.set("endDate", new Date(`${endDate}T23:59:59`).toISOString());
    try {
      const data = await api<{items: TicketItem[]; total: number}>(`/bingo/draws/my-tickets-pos?${q}`);
      setItems(data.items);
      setTotal(data.total);
    } catch (error) {
      setItems([]);
      setLoadError(error instanceof Error ? error.message : t("Não foi possível carregar os tickets."));
    }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [user, page]);
  const [draws, setDraws] = useState<Record<string, DrawInfo>>({});
  useEffect(() => {
    const missing = [...new Set(items.map(item => item.drawId).filter((id): id is string => Boolean(id) && !draws[id as string]))];
    missing.forEach(id => {
      api<Record<string, any>>(`/bingo/draws/${id}`)
        .then(draw => setDraws(previous => ({ ...previous, [id]: { number: draw.incrementalId ?? draw.drawNumber, scheduledAt: draw.scheduledAt, room: draw.room?.name } })))
        .catch(() => setDraws(previous => ({ ...previous, [id]: {} })));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);
  return <InnerShell><section className="inner-hero compact-inner"><p className="eyebrow"><Ticket /> {t("SUA ÁREA")}</p><h1>{t("Meus")} <em>{t("tickets")}</em></h1></section>
    {!user ? <section className="empty auth-empty"><Ticket /><h2>{t("Entre para ver seus tickets")}</h2><p>{t("Acompanhe suas cartelas, sorteios e premiações.")}</p><button className="btn btn-gold" onClick={() => openAuth("login")}>{t("Entrar agora")}</button></section> : <>
      <section className="search-bar panel ticket-filter"><label>{t("De")}<input type="date" value={startDate} onChange={e=>setStart(e.target.value)} /></label><label>{t("Até")}<input type="date" value={endDate} onChange={e=>setEnd(e.target.value)} /></label><button className="btn btn-blue" onClick={load}><Search />{t("Pesquisar")}</button></section>
      {loadError && <div className="notice ticket-error">{loadError}</div>}
      <section className="ticket-list panel">{loading ? <div className="loader" /> : items.length ? items.map(item => {
        const draw = item.drawId ? draws[item.drawId] : undefined;
        const when = draw?.scheduledAt || item.draw?.scheduledAt;
        const [statusLabel, statusClass] = ticketStatus(item);
        const prize = Number(item.totalprize || 0);
        return <article className={`ticket-item ${item.statuswin ? "ticket-win" : ""}`} key={item.id}>
          <div className="ti-id"><small>{t("Ticket")}</small><b>#{item.incrementalId}</b></div>
          <div className="ti-draw"><small>{t("Sorteio")}</small><b>{draw?.number ? `#${draw.number}` : item.drawId ? (draw ? "—" : "...") : "—"}</b>{when && <span>{new Date(when).toLocaleString(LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>}</div>
          <div className="ti-room"><small>{t("Sala")}</small><b>{draw?.room || item.room?.name || theme.siteName}</b></div>
          <div className="ti-bought"><small>{t("Comprado em")}</small><b>{new Date(item.createdAt).toLocaleString(LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</b></div>
          <div className="ti-value"><small>{t("Valor")}</small><b>{money(item.totalValue)}</b></div>
          <div className="ti-prize"><small>{t("Prêmio")}</small><b>{prize > 0 ? money(prize) : "—"}</b></div>
          <span className={`status ${statusClass}`}>{t(statusLabel)}</span>
        </article>;
      }) : <div className="empty"><Ticket /><h2>{t("Nenhum ticket encontrado")}</h2><p>{t("Quando você comprar, suas cartelas aparecerão aqui.")}</p></div>}</section>
      <div className="pagination"><button disabled={page===1} onClick={()=>setPage(p=>p-1)}><ChevronLeft /></button><span>{tf("Página {page} de {total}", { page, total: Math.max(1,Math.ceil(total/10)) })}</span><button disabled={page*10>=total} onClick={()=>setPage(p=>p+1)}><ChevronRight /></button></div>
    </>}
  </InnerShell>;
}
