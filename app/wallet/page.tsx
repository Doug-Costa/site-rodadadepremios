"use client";

import { ArrowDownToLine, ArrowUpFromLine, Clock3, WalletCards } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { InnerShell } from "@/components/inner-shell";
import { useApp } from "@/components/app-provider";
import { t, money, LOCALE, IS_PYG, CURRENCY_SYMBOL } from "@/lib/i18n";

// Valores rápidos da carteira demonstrativa, na escala da moeda do tema.
const QUICK_AMOUNTS = IS_PYG ? [10000,20000,50000,100000,200000] : [10,20,50,100,200];

type Transaction = { id: string; type: "deposit"|"withdraw"; amount: number; date: string; status: "DEMONSTRAÇÃO" };

export default function WalletPage() {
  const { user, openAuth } = useApp();
  const [transactions,setTransactions] = useState<Transaction[]>([]);
  const [mode,setMode] = useState<"deposit"|"withdraw">("deposit");
  const [notice,setNotice] = useState("");
  useEffect(() => { try { setTransactions(JSON.parse(localStorage.getItem("bingo_demo_wallet") || "[]")); } catch {} },[]);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(new FormData(event.currentTarget).get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return setNotice(t("Informe um valor válido."));
    const item: Transaction = { id: crypto.randomUUID(), type: mode, amount, date: new Date().toISOString(), status: "DEMONSTRAÇÃO" };
    const next = [item,...transactions]; setTransactions(next); localStorage.setItem("bingo_demo_wallet",JSON.stringify(next));
    setNotice(t(`${mode === "deposit" ? "Depósito" : "Retirada"} demonstrativo registrado. Nenhum dinheiro foi movimentado.`));
    event.currentTarget.reset();
  }
  return <InnerShell><section className="inner-hero compact-inner"><p className="eyebrow"><WalletCards /> {t("MINHA CONTA")}</p><h1>{t("Minha")} <em>{t("carteira")}</em></h1></section>
    {!user ? <div className="empty auth-empty"><WalletCards/><h2>{t("Entre para acessar a carteira")}</h2><button className="btn btn-gold" onClick={()=>openAuth("login")}>{t("Entrar")}</button></div> : <>
      <div className="demo-warning">{t("AMBIENTE DEMONSTRATIVO — depósitos e retiradas abaixo não movimentam dinheiro real.")}</div>
      <section className="wallet-grid"><article className="wallet-balance panel"><small>{t("Saldo disponível")}</small><strong>{IS_PYG ? money(user.balance) : `${user.symbol || "R$"} ${Number(user.balance || 0).toLocaleString("pt-BR",{minimumFractionDigits:2})}`}</strong><span>{t("Conta de")} {user.display_name}</span></article>
      <article className="wallet-action panel"><div className="wallet-tabs"><button className={mode==="deposit"?"active":""} onClick={()=>setMode("deposit")}><ArrowDownToLine/>{t("Depositar")}</button><button className={mode==="withdraw"?"active":""} onClick={()=>setMode("withdraw")}><ArrowUpFromLine/>{t("Retirar")}</button></div><form onSubmit={submit}><label>{t("Valor demonstrativo")}<div><span>{CURRENCY_SYMBOL}</span><input name="amount" type="number" min={IS_PYG ? "1000" : ".01"} step={IS_PYG ? "1000" : ".01"} placeholder={IS_PYG ? "0" : "0,00"} required /></div></label><div className="amount-pills">{QUICK_AMOUNTS.map(value=><button type="button" onClick={e=>{const form=e.currentTarget.closest("form");const input=form?.elements.namedItem("amount") as HTMLInputElement;if(input)input.value=String(value)}} key={value}>{IS_PYG ? money(value) : `R$ ${value}`}</button>)}</div><button className="btn btn-gold wide">{mode==="deposit"?t("Simular depósito"):t("Simular retirada")}</button></form></article></section>
      {notice && <div className="notice">{notice}</div>}
      <section className="panel wallet-history"><div className="panel-title"><h2><Clock3/>{t("Histórico demonstrativo")}</h2></div>{transactions.length?transactions.map(item=><article key={item.id}><span className={item.type}><i>{item.type==="deposit"?<ArrowDownToLine/>:<ArrowUpFromLine/>}</i><b>{item.type==="deposit"?t("Depósito"):t("Retirada")}</b></span><time>{new Date(item.date).toLocaleString(LOCALE)}</time><strong>{item.type==="deposit"?"+":"−"} {IS_PYG ? money(item.amount) : `R$ ${item.amount.toLocaleString("pt-BR",{minimumFractionDigits:2})}`}</strong><small>{t(item.status)}</small></article>):<div className="empty">{t("Nenhuma movimentação demonstrativa.")}</div>}</section>
    </>}
  </InnerShell>;
}
