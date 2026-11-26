"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { AuthData } from "@/lib/types";
import { refreshAccessToken } from "@/lib/api";
import { loginFromSeamlessToken } from "@/lib/api-seanless";
import { MobileNav } from "./mobile-nav";
import { PwaExperience } from "./pwa-experience";
import { ChatProvider } from "./chat-widget";

type ContextValue = {
  user: AuthData | null;
  setUser: (user: AuthData | null) => void;
  authOpen: boolean;
  setAuthOpen: (open: boolean) => void;
  authMode: "login" | "register";
  openAuth: (mode: "login" | "register") => void;
  // Modo seamless: sessão veio de um parceiro externo via token direto
  // (?token= em /live). Nesse modo o site não mostra header, menu nem
  // rodapé — só a página /live é acessível.
  seamless: boolean;
  seamlessError: string | null;
};

const AppContext = createContext<ContextValue | null>(null);

const SEAMLESS_ROUTE = "/live";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthData | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [seamless, setSeamless] = useState(false);
  const [seamlessError, setSeamlessError] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const affiliate = new URLSearchParams(window.location.search).get("affiliate")?.trim();
    if (affiliate) localStorage.setItem("bingo_affiliate_id", affiliate);

    async function restoreOrBootstrap() {
      const launchToken = window.location.pathname === SEAMLESS_ROUTE ? new URLSearchParams(window.location.search).get("token")?.trim() : null;
      if (launchToken) {
        setSeamless(true);
        const result = await loginFromSeamlessToken(launchToken);
        if (result.ok) setUser(result.auth);
        else setSeamlessError(result.message);
        return;
      }

      if (localStorage.getItem("bingo_is_seamless") === "true") setSeamless(true);

      const saved = localStorage.getItem("bingo_user");
      if (saved) try {
        const parsed = JSON.parse(saved) as AuthData;
        const token = localStorage.getItem("bingo_token");
        if (token && !isExpired(token)) setUser(parsed);
        else if (localStorage.getItem("bingo_refresh_token")) refreshAccessToken().then(setUser).catch(() => {
          localStorage.removeItem("bingo_token"); localStorage.removeItem("bingo_refresh_token"); localStorage.removeItem("bingo_user");
        });
        else { localStorage.removeItem("bingo_token"); localStorage.removeItem("bingo_user"); }
      } catch {}
    }
    restoreOrBootstrap();

    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const expired = () => { setUser(null); setAuthMode("login"); setAuthOpen(true); };
    const refreshed = (event: Event) => setUser((event as CustomEvent<AuthData>).detail);
    window.addEventListener("bingo:auth-expired", expired);
    window.addEventListener("bingo:auth-refreshed", refreshed);
    return () => { window.removeEventListener("bingo:auth-expired", expired); window.removeEventListener("bingo:auth-refreshed", refreshed); };
  }, []);

  // Trava de navegação: sessão seamless nunca sai de /live, mesmo se alguém
  // digitar outra rota na barra de endereço.
  useEffect(() => {
    if (seamless && pathname !== SEAMLESS_ROUTE) router.replace(SEAMLESS_ROUTE);
  }, [seamless, pathname, router]);

  const openAuth = (mode: "login" | "register") => { setAuthMode(mode); setAuthOpen(true); };
  return (
    <AppContext.Provider value={{ user, setUser, authOpen, setAuthOpen, authMode, openAuth, seamless, seamlessError }}>
      <ChatProvider user={user}>
        {children}
        {!seamless && <MobileNav user={user} openAuth={openAuth} />}
      </ChatProvider>
      {!seamless && <PwaExperience />}
    </AppContext.Provider>
  );
}

function isExpired(token: string) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" && payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}
