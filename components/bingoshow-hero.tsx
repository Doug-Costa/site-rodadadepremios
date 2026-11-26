"use client";

// Hero da home no tema "bingoshow" (NEXT_PUBLIC_THEME=bingoshow).
// O visual e as animações ficam em app/themes/bingoshow.css (".bs-hero").
// Arte: public/assets/bingoshow/ (originais em design/originais).

// O contador de cada sorteio fica na lista "Próximos sorteios" (draw-list.tsx).

import { Ticket } from "lucide-react";
import { tf, t } from "@/lib/i18n";
import { theme } from "@/lib/theme";

export function BingoShowHero({ onBuy }: { onBuy: () => void }) {
  return (
    <article className="hero bs-hero">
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
        <button className="btn btn-gold hero-button" onClick={onBuy}>
          <Ticket />
          {t("Comprar cartelas")}
        </button>
      </div>
    </article>
  );
}
