"use client";

import Link from "next/link";
import { AlarmClock, CalendarDays, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import type { Draw } from "@/lib/types";
import { Countdown } from "./countdown";
import { t, tf, money, LOCALE } from "@/lib/i18n";
import { THEME_ID } from "@/lib/theme";
import { ballDigitsClass, drawDate, drawNumber, drawTitle } from "@/lib/draws";

const colors = ["purple", "red", "gold"];
const nums = ["90", "30", "65"];
const bsColors = ["blue", "red", "yellow"];

function sameDay(a: Date, b: Date) { return a.toDateString() === b.toDateString(); }
function whenLabel(iso: string) {
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return "—";
  const now = new Date(); const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  if (sameDay(d, now)) return t("Hoje");
  if (sameDay(d, tomorrow)) return t("Amanhã");
  return d.toLocaleDateString(LOCALE, { weekday: "short", day: "2-digit", month: "2-digit" });
}
function timeLabel(iso: string) { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "--:--" : d.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" }); }

export function DrawList({ limit = 3 }: { limit?: number }) {
  const [draws, setDraws] = useState<Draw[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/next-draws")
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.message);
        setDraws(Array.isArray(data) ? data : []);
      })
      .catch(err => setError(err instanceof Error ? err.message : t("Falha ao carregar sorteios.")))
      .finally(() => setLoading(false));
  }, []);
  return (
    <section className="panel draws-panel">
      <div className="panel-title"><h2><CalendarDays />{t("Próximos sorteios")}</h2><Link href="/draws">{t("Ver todos")} <ChevronRight /></Link></div>
      <div className="draw-rows">
        {loading && <div className="draw-feedback"><div className="loader" /><span>{t("Buscando sorteios...")}</span></div>}
        {!loading && error && <div className="draw-feedback error-state"><strong>{t("Sorteios indisponíveis no momento")}</strong><span>{error}</span></div>}
        {!loading && !error && !draws.length && <div className="draw-feedback"><strong>{t("Nenhum sorteio disponível")}</strong><span>{t("Novas rodadas aparecerão aqui.")}</span></div>}
        {THEME_ID === "bingoshow" && draws.slice(0, limit).map((draw, i) => (
          <Link className="draw-row bs-draw-row" key={draw.id} href={`/draws?select=${draw.id}`}>
            <span className={`bs-ball bs-ball-${bsColors[i % 3]} ${ballDigitsClass(drawNumber(draw))}`}><b>{drawNumber(draw)}</b></span>
            <div className="bs-when"><small>{whenLabel(draw.scheduledAt)}</small><b>{timeLabel(draw.scheduledAt)}</b></div>
            <div className="bs-prize"><small>{t("Prêmio total")}</small><strong>{money(prize(draw,1) + prize(draw,2) + prize(draw,3) + drawJackpot(draw))}</strong></div>
            <div className="bs-timer"><AlarmClock /><Countdown date={draw.scheduledAt} compact /></div>
          </Link>
        ))}
        {THEME_ID !== "bingoshow" && draws.slice(0, limit).map((draw, i) => (
          <article className="draw-row" key={draw.id}>
            <div className={`ball ${colors[i % 3]}`}>{nums[i % 3]}</div>
            <div className="draw-copy">
              <h3>{drawTitle(draw)}</h3>
              <div className="mini-prizes"><span>1ª <b>{money(prize(draw,1))}</b></span><span>2ª <b>{money(prize(draw,2))}</b></span><span>3ª <b>{money(prize(draw,3))}</b></span></div>
              <strong>Total {money(prize(draw,1) + prize(draw,2) + prize(draw,3) + drawJackpot(draw))}</strong>
              {drawJackpot(draw) > 0 && <em>{t("+ Jackpot")} {money(drawJackpot(draw))}</em>}
              <small>{drawDate(draw)?.toLocaleString(LOCALE, { weekday: "short", hour: "2-digit", minute: "2-digit" }) ?? "—"}</small>
            </div>
            <Countdown date={draw.scheduledAt} />
            <Link className="row-action" href={`/draws?select=${draw.id}`} aria-label={t("Ver sorteio")}><ChevronRight /></Link>
          </article>
        ))}
      </div>
    </section>
  );
}


function safeNumber(value: unknown) { const parsed = Number(value); return Number.isFinite(parsed) ? parsed : 0; }
function prize(draw: Draw, line: 1|2|3) {
  const source = draw as Draw & Record<string, unknown>;
  return safeNumber(source[`prizeLine${line}`] ?? source[`prize${line}`] ?? source[`value_prize${line}`]);
}
function drawJackpot(draw: Draw) {
  const source = draw as Draw & Record<string, unknown>;
  const jackpot = source.jackpot as { currentAmount?: unknown; baseAmount?: unknown } | undefined;
  return safeNumber(source.jackpotAmount ?? source.value_jackpot ?? jackpot?.currentAmount ?? jackpot?.baseAmount);
}
