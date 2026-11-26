"use client";

import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";
import { theme } from "@/lib/theme";
import { t, tf } from "@/lib/i18n";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function PwaExperience() {
  const [splash, setSplash] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setSplash(false), 1500);
    const capture = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPrompt);
    };
    const installed = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.clearTimeout(splashTimer);
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function install() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") setInstallPrompt(null);
    else setDismissed(true);
  }

  return <>
    {splash && (theme.logo
      // eslint-disable-next-line @next/next/no-img-element
      ? <div className="pwa-splash" aria-hidden="true"><img className="pwa-splash-logo" src={theme.logo} alt="" /><em>{theme.tagline}</em></div>
      : <div className="pwa-splash" aria-hidden="true"><div className="pwa-splash-ball">★</div><strong>BINGO</strong><em>AO VIVO</em></div>)}
    {installPrompt && !dismissed && <aside className="install-pwa"><Download /><span><b>{tf("Instale o {app}", { app: theme.appName })}</b><small>{t("Acesse como aplicativo.")}</small></span><button onClick={install}>{t("Instalar")}</button><button className="install-close" onClick={() => setDismissed(true)} aria-label={t("Agora não")}><X /></button></aside>}
  </>;
}
