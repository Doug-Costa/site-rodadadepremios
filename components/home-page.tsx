
'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Radio,
  Gift,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Users,
  WalletCards,
  Zap,
} from 'lucide-react';
import { Header } from './header';
import { AuthModal } from './auth-modal';
import { DrawList } from './draw-list';
import { useApp } from './app-provider';
import { SiteFooter } from './site-footer';
import { telegramLogin } from '@/lib/api';
import { theme, THEME_ID } from '@/lib/theme';
import { LoteriaiHero } from './loteriai-hero';
import { BrandBadge } from './logo';
import { BingoShowHero } from './bingoshow-hero';
import { t, tf, money, IS_PYG } from '@/lib/i18n';
import type { Draw } from '@/lib/types';
import { drawNumber } from '@/lib/draws';

// Conteúdo ilustrativo (não vem da API) — uma versão por idioma/moeda.
const winners = IS_PYG ? [
  ['María G.', 'Sorteo Especial', money(100000000), 'Hoy, 15:42'],
  ['José R.', 'Sorteo de la Tarde', money(10000000), 'Hoy, 13:18'],
  ['Laura M.', 'Sorteo de la Mañana', money(2000000), 'Hoy, 11:05'],
] : [
  ['Flávia G.', 'Bingo Especial', 'R$ 5.000,00', 'Hoje às 15:42'],
  ['Carlos A.', 'Bingo da Tarde', 'R$ 2.000,00', 'Hoje às 13:18'],
  ['Marcos S.', 'Bingo da Manhã', 'R$ 1.000,00', 'Hoje às 11:05'],
];
const featuredJackpot = IS_PYG ? money(250000000) : 'R$ 25.000,00';
const BS = THEME_ID === 'bingoshow';

// Bingo Show: nada de valor ou ganhador inventado. O card de prêmio mostra o
// prêmio total do próximo sorteio real (POST /bingo/tvapp/next-draws via
// /api/next-draws); sem sorteio agendado, mostra "Em breve".
function drawTotal(draw: Draw) {
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  return n(draw.prizeLine1) + n(draw.prizeLine2) + n(draw.prizeLine3);
}
function NextPrizeBenefit() {
  const [next, setNext] = useState<Draw | null | undefined>(undefined);
  useEffect(() => {
    fetch('/api/next-draws')
      .then(r => (r.ok ? r.json() : []))
      .then((data: Draw[]) => {
        const future = (Array.isArray(data) ? data : [])
          .filter(d => new Date(d.scheduledAt).getTime() > Date.now())
          .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
        setNext(future[0] ?? null);
      })
      .catch(() => setNext(null));
  }, []);
  const number = next ? drawNumber(next) : '';
  return (
    <div>
      <small>{number ? tf('Prêmio do sorteio #{id}', { id: number }) : t('Prêmio do próximo sorteio')}</small>
      <strong>{next === undefined ? '…' : next && drawTotal(next) > 0 ? money(drawTotal(next)) : t('Em breve')}</strong>
    </div>
  );
}

export function HomePage() {
  const { user, openAuth, setUser } = useApp();
  const searchParams = useSearchParams();

  // Efeito para login automático via Telegram ou Seamless
  useEffect(() => {
    const telegramId = searchParams.get('telegramId');
    const affiliate = searchParams.get('affiliate');

    // Salva código de afiliado, se presente
    if (affiliate) {
      localStorage.setItem('bingo_affiliate_id', affiliate);
    }

    // Se já estiver logado (token no localStorage) ou já tem usuário, não faz nada
    if (user || localStorage.getItem('bingo_token')) {
      return;
    }

    // Login via token direto de parceiro (Seamless) não é tratado aqui: ele
    // só funciona em /live?token=..., que abre sem menu (ver app-provider.tsx
    // e lib/api-seanless.ts). Um token de parceiro colado na home não deve
    // dar acesso ao site completo.
    const performLogin = async () => {
      if (!telegramId) return;
      try {
        const authData = await telegramLogin(telegramId);
        setUser(authData);
        // Remove o parâmetro da URL para não ficar exposto
        const url = new URL(window.location.href);
        url.searchParams.delete('telegramId');
        window.history.replaceState({}, '', url.toString());
      } catch (error) {
        console.error('Falha no login automático:', error);
        // Se falhar, não redireciona, apenas mostra erro (opcional)
      }
    };

    performLogin();
  }, [searchParams, user, setUser]);

  // Função "Comprar"
  const buy = () => (user ? location.assign('/draws') : openAuth('register'));

  return (
    <>
      <div className="ambient">
        <i />
        <i />
        <i />
      </div>
      <main className="site-shell">
        <Header />
        <section className="hero-grid">
          {BS ? <BingoShowHero onBuy={buy} /> : THEME_ID === 'loteriai' ? <LoteriaiHero onBuy={buy} jackpot={featuredJackpot} /> : (
            <article className="hero">
              <div className="hero-content">
                <p className="eyebrow">
                  <Sparkles /> {t('TODO DIA É DIA DE SORTE')}
                </p>
                <h1>
                  {t('A sua sorte')}<br />
                  <em>{t('pode mudar')}</em>
                  <br />
                  <span>{t('hoje!')}</span>
                </h1>
                <p>
                  {t('Diversão que')} <b>{t('premia de verdade.')}</b>
                </p>
                <button className="btn btn-gold hero-button" onClick={buy}>
                  <Ticket />
                  {t('Comprar tickets')} <ChevronRight />
                </button>
              </div>
              <div className="float-ball ball blue b1">11</div>
              <div className="float-ball ball red b2">30</div>
              <div className="float-ball ball purple b3">90</div>
              <div className="hero-dots">
                <i />
                <i className="active" />
                <i />
              </div>
            </article>
          )}
          <DrawList />
        </section>

        <section className="benefit-grid">
          <article className="benefit jackpot">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {BS ? <img className="bs-benefit-art" src="/assets/bingoshow/trofeu.webp" alt="" /> : <Trophy />}
            {BS ? <NextPrizeBenefit /> : (
              <div>
                <small>{t('Jackpot acumulado')}</small>
                <strong>{featuredJackpot}</strong>
              </div>
            )}
          </article>
          <article className="benefit">
            <ShieldCheck />
            <div>
              <strong>{t('100% seguro')}</strong>
              <small>{BS ? t('Seus dados e pagamentos protegidos.') : t('Seus dados sempre protegidos')}</small>
            </div>
          </article>
          <article className="benefit">
            <Zap />
            <div>
              <strong>{t('Pagamentos rápidos')}</strong>
              <small>{BS ? t('Receba seus prêmios com agilidade.') : t('Prêmios pagos via PIX')}</small>
            </div>
          </article>
          <article className="benefit">
            <Gift />
            <div>
              <strong>{t('Super promoções')}</strong>
              <small>{BS ? t('Ofertas especiais e cartelas bônus.') : t('Mais chances de ganhar')}</small>
            </div>
          </article>
        </section>

        <section className="lower-grid">
          <article className="panel winners">
            <div className="panel-title">
              <h2>
                {BS ? <Sparkles /> : <Trophy />}
                {BS ? t('Como jogar') : t('Últimos ganhadores')}
              </h2>
              <button>{t('Ver todos')}</button>
            </div>
            {BS && (
              <ol className="bs-steps">
                <li><CalendarDays /><div><strong>{t('Escolha o sorteio')}</strong><small>{t('Veja os próximos sorteios e os prêmios de cada rodada.')}</small></div></li>
                <li><Ticket /><div><strong>{t('Compre suas cartelas')}</strong><small>{t('Escolha a quantidade e confirme a compra.')}</small></div></li>
                <li><Radio /><div><strong>{t('Acompanhe ao vivo')}</strong><small>{t('Suas cartelas são marcadas sozinhas a cada bola.')}</small></div></li>
                <li><Trophy /><div><strong>{t('Linha, duas linhas ou bingo')}</strong><small>{t('Completou? O prêmio é seu.')}</small></div></li>
              </ol>
            )}
            {!BS && winners.map((winner, i) => (
              <div className="winner-row" key={winner[0]}>
                <span className={`avatar av${i + 1}`}>{winner[0][0]}</span>
                <strong>{winner[0]}</strong>
                <span>{winner[1]}</span>
                <b>{winner[2]}</b>
                <small>{winner[3]}</small>
              </div>
            ))}
            {!BS && <div className="crowd">
              <div>
                <Users />
                <b>+10.000</b>
                <small>{t('jogadores online')}</small>
              </div>
              <div>
                <BadgeCheck />
                <b>{t('Sorteios')}</b>
                <small>{t('todos os dias')}</small>
              </div>
              <div>
                <WalletCards />
                <b>{t('Prêmios')}</b>
                <small>{t('milionários')}</small>
              </div>
            </div>}
          </article>
          <article className="buy-card">
            <div>
              {!BS && <p className="eyebrow">{t('SUA CHANCE COMEÇA AQUI')}</p>}
              <h2>
                {BS ? t('Compre suas') : t('Compre seus')}
                <br />
                {BS ? <em>{t('cartelas')}</em> : t('tickets')}
              </h2>
              <p>
                {BS ? t('Escolha suas cartelas, participe dos sorteios e concorra a prêmios incríveis!') : <>{t('Escolha seus números')}<br />{t('e boa sorte!')}</>}
              </p>
              <button className="btn btn-gold" onClick={buy}>
                <Ticket />
                {BS ? t('Comprar cartelas') : t('Comprar agora')}
              </button>
            </div>
            {BS ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="bs-buy-art" src="/assets/bingoshow/cartelas.webp" alt="" />
            ) : (
              <div className="ticket-stack">
                <i />
                <i />
                <i />
              </div>
            )}
          </article>
          <article className="promo-card" id="promocoes">
            {theme.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="promo-logo" src={theme.logo} alt={theme.siteName} />
            ) : BS ? <BrandBadge large /> : (
              <>
                <span>♛</span>
                <h2>
                  BINGO
                  <br />
                  <em>SHOW</em>
                </h2>
              </>
            )}
            {BS ? <p className="bs-slogan">{t('A sorte te espera!')}</p> : <p>
              {t('Muito mais que um jogo,')}
              <br />
              <b>{t('uma experiência!')}</b>
            </p>}
            <Link className={BS ? 'btn bs-btn-red' : 'neon-button'} href="/draws">
              {BS ? <>{t('Jogar agora')} <ChevronRight /></> : t('Jogue agora!')}
            </Link>
          </article>
        </section>
        <SiteFooter />
      </main>
      <AuthModal />
    </>
  );
}

/*

"use client";

import Link from "next/link";
import { BadgeCheck, ChevronRight, Gift, ShieldCheck, Sparkles, Ticket, Trophy, Users, WalletCards, Zap } from "lucide-react";
import { Header } from "./header";
import { AuthModal } from "./auth-modal";
import { DrawList } from "./draw-list";
import { useApp } from "./app-provider";
import { SiteFooter } from "./site-footer";

const winners = [
  ["Flávia G.", "Bingo Especial", "R$ 5.000,00", "Hoje às 15:42"],
  ["Carlos A.", "Bingo da Tarde", "R$ 2.000,00", "Hoje às 13:18"],
  ["Marcos S.", "Bingo da Manhã", "R$ 1.000,00", "Hoje às 11:05"]
];

export function HomePage() {
  const { user, openAuth } = useApp();
  const buy = () => user ? location.assign("/draws") : openAuth("register");
  return <>
    <div className="ambient"><i /><i /><i /></div>
    <main className="site-shell">
      <Header />
      <section className="hero-grid">
        <article className="hero">
          <div className="hero-content">
            <p className="eyebrow"><Sparkles /> TODO DIA É DIA DE SORTE</p>
            <h1>A sua sorte<br /><em>pode mudar</em><br /><span>hoje!</span></h1>
            <p>Diversão que <b>premia de verdade.</b></p>
            <button className="btn btn-gold hero-button" onClick={buy}><Ticket />Comprar tickets <ChevronRight /></button>
          </div>
          <div className="float-ball ball blue b1">11</div><div className="float-ball ball red b2">30</div><div className="float-ball ball purple b3">90</div>
          <div className="hero-dots"><i /><i className="active" /><i /></div>
        </article>
        <DrawList />
      </section>

      <section className="benefit-grid">
        <article className="benefit jackpot"><Trophy /><div><small>Jackpot acumulado</small><strong>R$ 25.000,00</strong></div></article>
        <article className="benefit"><ShieldCheck /><div><strong>100% seguro</strong><small>Seus dados sempre protegidos</small></div></article>
        <article className="benefit"><Zap /><div><strong>Pagamentos rápidos</strong><small>Prêmios pagos via PIX</small></div></article>
        <article className="benefit"><Gift /><div><strong>Super promoções</strong><small>Mais chances de ganhar</small></div></article>
      </section>

      <section className="lower-grid">
        <article className="panel winners">
          <div className="panel-title"><h2><Trophy />Últimos ganhadores</h2><button>Ver todos</button></div>
          {winners.map((winner, i) => <div className="winner-row" key={winner[0]}>
            <span className={`avatar av${i + 1}`}>{winner[0][0]}</span><strong>{winner[0]}</strong><span>{winner[1]}</span><b>{winner[2]}</b><small>{winner[3]}</small>
          </div>)}
          <div className="crowd"><div><Users /><b>+10.000</b><small>jogadores online</small></div><div><BadgeCheck /><b>Sorteios</b><small>todos os dias</small></div><div><WalletCards /><b>Prêmios</b><small>milionários</small></div></div>
        </article>
        <article className="buy-card"><div><p className="eyebrow">SUA CHANCE COMEÇA AQUI</p><h2>Compre seus<br />tickets</h2><p>Escolha seus números<br />e boa sorte!</p><button className="btn btn-gold" onClick={buy}><Ticket />Comprar agora</button></div><div className="ticket-stack"><i /><i /><i /></div></article>
        <article className="promo-card" id="promocoes"><span>♛</span><h2>BINGO<br /><em>SHOW</em></h2><p>Muito mais que um jogo,<br /><b>uma experiência!</b></p><Link className="neon-button" href="/draws">Jogue agora!</Link></article>
      </section>
      <SiteFooter />
    </main>
    <AuthModal />
  </>;
}
*/