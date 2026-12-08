"use client";

// Hero da home no tema "bingoshow" (NEXT_PUBLIC_THEME=bingoshow): 3 banners que
// alternam sozinhos (mesma mecânica do hero do Loteria I).
//   1) "Participe do próximo sorteio!" (globo, bolas e brilhos)
//   2) Prêmio do próximo sorteio: acumulado (jackpot) ou soma dos prêmios
//   3) Próximo sorteio: número, horário, contagem regressiva e prêmios
// Nada de valor inventado: 2 e 3 usam o próximo sorteio real (lib/use-next-draws.ts);
// sem sorteio agendado mostram "Em breve".
// O visual e as animações ficam em app/themes/bingoshow.css (".bs-hero", ".bs-slide").
// Arte: public/assets/bingoshow/ (originais em design/originais).

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Ticket, Trophy } from "lucide-react";
import { tf, t, money, LOCALE } from "@/lib/i18n";
import { theme } from "@/lib/theme";
import { useNextDraws } from "@/lib/use-next-draws";
import { drawNumber } from "@/lib/draws";
import { Countdown } from "./countdown";
import { drawJackpot, drawPrize } from "./draw-buy-card";

const SLIDES = 3;
const INTERVAL_MS = 7000;

export function BingoShowHero({ onBuy }: { onBuy: () => void }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const { upcoming, loading } = useNextDraws(1);
  const next = upcoming[0];

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setActive(v => (v + 1) % SLIDES), INTERVAL_MS);
    return () => clearTimeout(id);
  }, [active, paused]);

  const go = (step: number) => setActive(v => (v + step + SLIDES) % SLIDES);
  const slide = (n: number) => `bs-slide bs-slide-${n + 1}${active === n ? " active" : ""}`;
  const tab = (n: number) => (active === n ? 0 : -1);

  const jackpot = next ? drawJackpot(next) : 0;
  const prizes = next ? ([1, 2, 3] as const).map(l => drawPrize(next, l)) : [0, 0, 0];
  const total = prizes.reduce((a, b) => a + b, 0);
  const featured = jackpot > 0 ? jackpot : total;
  const when = next ? new Date(next.scheduledAt) : null;
  const sameDay = when && when.toDateString() === new Date().toDateString();
  const whenLabel = when
    ? `${sameDay ? t("Hoje") : when.toLocaleDateString(LOCALE, { day: "2-digit", month: "2-digit" })} · ${when.toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" })}`
    : "";

  return (
    <article
      className="hero bs-hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* 1 — Participe do próximo sorteio */}
      <div className={slide(0)} aria-hidden={active !== 0}>
        <div className="bs-hero-art" aria-hidden="true">
          <span className="bs-hero-glow" />
          <span className="bs-hero-stage" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="bs-hero-globe" src="/assets/bingoshow/globo-hero.webp" alt="" />
          <span className="bs-ball bs-ball-red bs-float f1"><b>12</b></span>
          <span className="bs-ball bs-ball-blue bs-float f2"><b>37</b></span>
          <span className="bs-ball bs-ball-green bs-float f3"><b>05</b></span>
          <span className="bs-ball bs-ball-purple bs-float f4"><b>48</b></span>
          <i className="bs-spark s1" /><i className="bs-spark s2" /><i className="bs-spark s3" />
        </div>
        <div className="hero-content">
          <p className="bs-pill">{t("A sua sorte começa aqui")}</p>
          <h1>
            {t("Participe do")}
            <br />
            <em>{t("próximo sorteio!")}</em>
          </h1>
          <p className="bs-lead">
            {tf("Compre suas cartelas, concorra a grandes prêmios e viva a emoção {marca}!", { marca: theme.siteNameWithArticle || `do ${theme.siteName}` })}
          </p>
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={tab(0)}>
            <Ticket />
            {t("Comprar cartelas")}
          </button>
        </div>
      </div>

      {/* 2 — Prêmio acumulado / prêmios do próximo sorteio */}
      <div className={slide(1)} aria-hidden={active !== 1}>
        <div className="bs-s2-art" aria-hidden="true">
          <span className="bs-hero-glow" />
          <span className="bs-hero-stage" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="bs-s2-trophy" src="/assets/bingoshow/trofeu-louros.webp" alt="" />
          <i className="bs-spark s1" /><i className="bs-spark s2" /><i className="bs-spark s3" />
        </div>
        <div className="bs-s2-rain" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}
        </div>
        <div className="hero-content">
          <p className="bs-pill"><Trophy /> {jackpot > 0 ? t("Prêmio acumulado") : t("Prêmios do próximo sorteio")}</p>
          <h2 className="bs-s2-value" key={featured}>
            {featured > 0 ? money(featured) : loading ? "…" : t("Em breve")}
          </h2>
          <p className="bs-lead">
            {featured > 0 ? t("Pode ser seu! Garanta suas cartelas e concorra.") : t("Novos sorteios serão anunciados em breve. Fique de olho!")}
          </p>
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={tab(1)}>
            <Ticket />
            {t("Quero concorrer")}
          </button>
        </div>
      </div>

      {/* 3 — Próximo sorteio: contagem e prêmios */}
      <div className={slide(2)} aria-hidden={active !== 2}>
        <div className="bs-s3-art" aria-hidden="true">
          <span className="bs-hero-glow" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="bs-s3-cards" src="/assets/bingoshow/cartelas.webp" alt="" />
          <span className="bs-ball bs-ball-yellow bs-float f1"><b>07</b></span>
          <i className="bs-spark s1" /><i className="bs-spark s2" />
        </div>
        <div className="hero-content">
          <p className="bs-pill">
            <CalendarDays /> {next ? `${t("Sorteio")}${drawNumber(next) ? ` #${drawNumber(next)}` : ""} · ${whenLabel}` : t("Próximo sorteio")}
          </p>
          <h2 className="bs-s3-title">{t("Ainda não tem")} <em>{t("sua cartela?")}</em></h2>
          {next ? (
            <>
              <div className="bs-count"><Countdown date={next.scheduledAt} /></div>
              <ul className="bs-s3-prizes">
                {[t("Linha"), t("2 linhas"), t("Cartela cheia")].map((label, i) => (
                  <li key={label} style={{ "--i": i } as CSSProperties}><small>{label}</small><b>{money(prizes[i])}</b></li>
                ))}
              </ul>
            </>
          ) : (
            <p className="bs-lead">{loading ? "…" : t("Novos sorteios serão anunciados em breve. Fique de olho!")}</p>
          )}
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={tab(2)}>
            <Ticket />
            {t("Comprar cartelas")}
          </button>
        </div>
      </div>

      <button className="bs-hero-arrow prev" onClick={() => go(-1)} aria-label={t("Anterior")}><ChevronLeft /></button>
      <button className="bs-hero-arrow next" onClick={() => go(1)} aria-label={t("Próximo")}><ChevronRight /></button>
      <div className="bs-hero-dots">
        {Array.from({ length: SLIDES }, (_, n) => (
          <button key={n} className={active === n ? "active" : ""} onClick={() => setActive(n)} aria-label={`${n + 1}`} />
        ))}
      </div>
    </article>
  );
}
