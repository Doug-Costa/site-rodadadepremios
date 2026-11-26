"use client";

import Link from "next/link";
import { CalendarDays, Gift, Headphones, Home, LogOut, Menu, Radio, Ticket, UserRound, X } from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { useApp } from "./app-provider";
import { useChat } from "./chat-widget";
import { t, money } from "@/lib/i18n";

export function Header() {
  const [menu, setMenu] = useState(false);
  const pathname = usePathname();
  const { user, setUser, openAuth } = useApp();
  const { balance, open, setOpen } = useChat();
  const logout = () => { localStorage.removeItem("bingo_token"); localStorage.removeItem("bingo_refresh_token"); localStorage.removeItem("bingo_user"); setUser(null); };
  const liveBalance = user ? (balance ?? Number(user.balance)) : 0;

  const openSupport = () => {
    setMenu(false);
    if (!user) { openAuth("login"); return; }
    setOpen(!open);
  };

  return (
    <header className="header">
      <Logo />
      <button className="menu-button" onClick={() => setMenu(!menu)} aria-label={t("Abrir menu")}>{menu ? <X /> : <Menu />}</button>
      <nav className={menu ? "nav open" : "nav"} onClick={() => setMenu(false)}>
        <Link href="/" className={pathname === "/" ? "active" : undefined}><Home />{t("Início")}</Link>
        <Link href="/draws" className={pathname === "/draws" ? "active" : undefined}><CalendarDays />{t("Sorteios")}</Link>
        <Link href="/tickets" className={pathname === "/tickets" ? "active" : undefined}><Ticket />{t("Meus tickets")}</Link>
        <Link href="/live" className={pathname === "/live" ? "active" : undefined}><Radio />{t("Ao vivo")}</Link>
        <a href="#promocoes"><Gift />{t("Promoções")}</a>
        <button type="button" onClick={openSupport}><Headphones />{t("Suporte")}</button>
      </nav>
      <div className="account">
        {user ? <>
          <Link href="/profile" className="user-chip">
            <UserRound />
            <span>{t("Olá,")}{" "}<b>{user.display_name?.split(" ")[0] || t("Jogador")}</b><small>{money(liveBalance)}</small></span>
          </Link>
          <button className="icon-button" onClick={logout} aria-label={t("Sair")}><LogOut /></button>
        </> : <>
          <button className="btn btn-ghost" onClick={() => openAuth("login")}>{t("Entrar")}</button>
          <button className="btn btn-gold compact register-btn" onClick={() => openAuth("register")}>{t("Cadastre-se")}</button>
        </>}
      </div>
    </header>
  );
}
