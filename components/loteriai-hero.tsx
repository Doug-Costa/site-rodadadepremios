'use client';

// Hero da home no tema Loteria I: 3 slides animados que alternam sozinhos.
//   1) "Tu suerte puede cambiar ¡hoy!" (globo, harpa, ampulheta e trevo animados)
//   2) Convite para comprar cartón (mesmo visual da propaganda da tela ao vivo)
//   3) Pozo acumulado (pote de prêmio com moedas caindo)
// Só é usado quando NEXT_PUBLIC_THEME=loteriai (ver components/home-page.tsx);
// o visual e as animações ficam em app/themes/loteriai.css (".lt-hero").

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Sparkles, Ticket, Trophy } from 'lucide-react';
import { theme } from '@/lib/theme';
import { t } from '@/lib/i18n';

const SLIDES = 3;
const INTERVAL_MS = 7000;

export function LoteriaiHero({ onBuy, jackpot }: { onBuy: () => void; jackpot: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => setActive(v => (v + 1) % SLIDES), INTERVAL_MS);
    return () => clearTimeout(id);
  }, [active, paused]);

  const go = (step: number) => setActive(v => (v + step + SLIDES) % SLIDES);
  const slide = (n: number) => `lt-slide lt-slide-${n + 1}${active === n ? ' active' : ''}`;

  return (
    <article
      className="hero lt-hero"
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
      {/* 1 — Tu suerte puede cambiar ¡hoy! */}
      <div className={slide(0)} aria-hidden={active !== 0}>
        <div className="lt-s1-art" aria-hidden>
          <img className="lt-s1-harp" src="/assets/loteriai/harpa.webp" alt="" />
          <img className="lt-s1-globe" src="/assets/loteriai/globo.webp" alt="" />
          <img className="lt-s1-glass" src="/assets/loteriai/ampulheta.webp" alt="" />
          <img className="lt-s1-clover" src="/assets/loteriai/trevo.webp" alt="" />
        </div>
        <div className="hero-content">
          <p className="eyebrow"><Sparkles /> {t('TODO DIA É DIA DE SORTE')}</p>
          <h1>
            {t('A sua sorte')}<br />
            <em>{t('pode mudar')}</em>
            <br />
            <span>{t('hoje!')}</span>
          </h1>
          <p>{t('Diversão que')} <b>{t('premia de verdade.')}</b></p>
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={active === 0 ? 0 : -1}>
            <Ticket /> {t('Comprar tickets')} <ChevronRight />
          </button>
        </div>
      </div>

      {/* 2 — ¿Todavía no tenés tu cartón? */}
      <div className={slide(1)} aria-hidden={active !== 1}>
        <div className="lt-s2-art" aria-hidden>
          <i className="lt-s2-lace" />
          {theme.logo && <img className="lt-s2-logo" src={theme.logo} alt="" />}
          <i className="lt-s2-clover" />
        </div>
        <div className="hero-content lt-s2-copy">
          <div className="lt-s2-balls" aria-hidden>
            {[7, 21, 45, 90].map((n, i) => <b style={{ '--i': i } as React.CSSProperties} key={n}>{n}</b>)}
          </div>
          <p className="eyebrow">{t('Ainda não tem cartela?')}</p>
          <h2>{t('Sua sorte pode estar no próximo sorteio!')}</h2>
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={active === 1 ? 0 : -1}>
            <Ticket /> {t('Comprar tickets')} <ChevronRight />
          </button>
        </div>
        <i className="lt-s2-coins" aria-hidden />
      </div>

      {/* 3 — Pozo acumulado */}
      <div className={slide(2)} aria-hidden={active !== 2}>
        <div className="lt-s3-rain" aria-hidden>
          {Array.from({ length: 12 }, (_, i) => <i style={{ '--i': i } as React.CSSProperties} key={i}>₲</i>)}
        </div>
        <div className="hero-content lt-s3-copy">
          <p className="eyebrow"><Trophy /> {t('Jackpot acumulado')}</p>
          <h2>{jackpot}</h2>
          <p>{t('Pode ser seu no próximo sorteio!')}</p>
          <button className="btn btn-gold hero-button" onClick={onBuy} tabIndex={active === 2 ? 0 : -1}>
            <Ticket /> {t('Comprar tickets')} <ChevronRight />
          </button>
        </div>
        <div className="lt-s3-art" aria-hidden>
          <i className="lt-s3-rays" />
          <img className="lt-s3-pot" src="/assets/loteriai/pote-premio.webp" alt="" />
          <img className="lt-s3-coins" src="/assets/loteriai/moedas-guarani.webp" alt="" />
        </div>
      </div>

      <div className="hero-dots lt-hero-dots">
        {Array.from({ length: SLIDES }, (_, n) => (
          <button key={n} className={active === n ? 'active' : ''} onClick={() => setActive(n)} aria-label={`${n + 1}`} />
        ))}
      </div>
    </article>
  );
}
