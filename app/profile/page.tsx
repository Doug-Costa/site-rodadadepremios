"use client";

import { KeyRound, LogOut, Mail, ShieldCheck, UserRound, WalletCards } from "lucide-react";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { InnerShell } from "@/components/inner-shell";
import { useApp } from "@/components/app-provider";
import { api } from "@/lib/api";
import { t, money, IS_PYG } from "@/lib/i18n";

export default function ProfilePage() {
  const { user,setUser,openAuth } = useApp();
  const [message,setMessage] = useState(""); const [busy,setBusy] = useState(false);
  function logout(){localStorage.removeItem("bingo_token");localStorage.removeItem("bingo_refresh_token");localStorage.removeItem("bingo_user");setUser(null);location.assign("/")}
  async function changePassword(event: FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");const form=new FormData(event.currentTarget);
    if(form.get("newPassword")!==form.get("confirmPassword")){setBusy(false);return setMessage(t("As novas senhas não coincidem."));}
    try{await api("/auth/player/change-password",{method:"POST",body:JSON.stringify({currentPassword:form.get("currentPassword"),newPassword:form.get("newPassword")})});setMessage(t("Senha alterada com sucesso."));event.currentTarget.reset()}
    catch(error){setMessage(error instanceof Error?error.message:t("Não foi possível alterar a senha."))}finally{setBusy(false)}
  }
  return <InnerShell><section className="inner-hero compact-inner"><p className="eyebrow"><UserRound/> {t("MINHA CONTA")}</p><h1>{t("Meu")} <em>{t("perfil")}</em></h1></section>
    {!user?<div className="empty auth-empty"><UserRound/><h2>{t("Entre para acessar seu perfil")}</h2><button className="btn btn-gold" onClick={()=>openAuth("login")}>{t("Entrar")}</button></div>:<section className="profile-grid">
      <article className="profile-card panel"><div className="profile-avatar">{user.display_name?.[0]||"J"}</div><h2>{user.display_name}</h2><p><Mail/> {String(user.email||t("E-mail da conta"))}</p><span><ShieldCheck/> {t("Conta verificada")}</span><div className="profile-balance"><small>{t("Saldo")}</small><strong>{IS_PYG ? money(user.balance) : `${user.symbol||"R$"} ${Number(user.balance||0).toLocaleString("pt-BR",{minimumFractionDigits:2})}`}</strong></div><Link className="btn btn-blue wide" href="/wallet"><WalletCards/>{t("Abrir carteira")}</Link><button className="logout-profile" onClick={logout}><LogOut/>{t("Sair da conta")}</button></article>
      <article className="password-card panel"><KeyRound/><h2>{t("Alterar senha")}</h2><p>{t("Use uma senha forte e diferente das demais.")}</p><form onSubmit={changePassword}><label>{t("Senha atual")}<input name="currentPassword" type="password" required /></label><label>{t("Nova senha")}<input name="newPassword" type="password" minLength={8} required /></label><label>{t("Confirmar nova senha")}<input name="confirmPassword" type="password" minLength={8} required /></label>{message&&<div className="notice">{message}</div>}<button className="btn btn-gold wide" disabled={busy}>{busy?t("Aguarde..."):t("Atualizar senha")}</button></form></article>
    </section>}
  </InnerShell>
}
