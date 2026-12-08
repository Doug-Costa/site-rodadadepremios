"use client";

import { ShoppingCart, X } from "lucide-react";
import { useState } from "react";
import type { Draw } from "@/lib/types";
import { Countdown } from "./countdown";
import { DrawBuyCard } from "./draw-buy-card";
import { api } from "@/lib/api";
import { useApp } from "./app-provider";
import { useNextDraws } from "@/lib/use-next-draws";
import { t, tf, LOCALE } from "@/lib/i18n";

// Botão "Comprar ticket" do /live. A lista vem de lib/use-next-draws.ts
// (a mesma da home e do /draws): relê a cada 5 min e quando o SSE avisa
// (evento "bingo:next-draws-refresh"); sorteio cujo horário passou some na hora.
export function LiveNextDraw() {
  const { upcoming: futureDraws } = useNextDraws(1);
  const [open, setOpen] = useState(false);
  const next = futureDraws[0];
  if (!next) return null;
  return <><button className="next-draw-trigger" onClick={() => setOpen(true)}><ShoppingCart /><div className="next-draw-copy"><em>{t("Comprar ticket")}</em><span><b>{new Date(next.scheduledAt).toLocaleString(LOCALE, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</b></span></div><div className="next-draw-timer"><small>{t("PRÓXIMO EM")}</small><Countdown date={next.scheduledAt} compact /></div></button>{open && <LiveBuyModal draws={futureDraws} onClose={() => setOpen(false)} />}</>;
}

// Modal "Compre sem sair do ao vivo": os mesmos cards do /draws (DrawBuyCard).
function LiveBuyModal({ draws, onClose }: { draws: Draw[]; onClose: () => void }) {
  const { user, openAuth } = useApp();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  async function buy(draw: Draw) {
    if (!user) { onClose(); return openAuth("login"); }
    const quantity = quantities[draw.id] || 5;
    setBusy(draw.id); setMessage("");
    try {
      await api(`/bingo/draws/${draw.id}/tickets`, { method: "POST", body: JSON.stringify({ quantity }) });
      setMessage(tf("{n} cartelas compradas para {time}.", { n: quantity, time: new Date(draw.scheduledAt).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }) }));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t("Falha na compra."));
    } finally {
      setBusy("");
    }
  }
  return <div className="modal-backdrop live-buy-backdrop"><section className="live-buy-modal panel"><button className="modal-close" onClick={onClose}><X /></button><p className="eyebrow"><ShoppingCart /> {t("COMPRE SEM SAIR DO AO VIVO")}</p><h2>{t("Próximos sorteios")}</h2>{message && <div className="notice">{message}</div>}<div className="cards-grid live-buy-cards">{draws.map((draw, i) => <DrawBuyCard key={draw.id} draw={draw} index={i} quantity={quantities[draw.id] || 5} onQuantity={value => setQuantities(q => ({ ...q, [draw.id]: value }))} busy={busy === draw.id} onBuy={() => buy(draw)} buyLabel={t("Comprar")} />)}</div></section></div>;
}
