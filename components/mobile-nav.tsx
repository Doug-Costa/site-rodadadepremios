"use client";

import Link from "next/link";
import { CalendarDays, Headphones, Home, Radio, UserRound, WalletCards } from "lucide-react";
import { usePathname } from "next/navigation";
import type { AuthData } from "@/lib/types";
import { useChat } from "./chat-widget";
import { t } from "@/lib/i18n";

const links = [
  ["/", "Início", Home],
  ["/draws", "Sorteios", CalendarDays],
  ["/live", "Ao vivo", Radio],
  ["/wallet", "Carteira", WalletCards],
  ["/profile", "Perfil", UserRound],
] as const;

export function MobileNav({ user, openAuth }: { user: AuthData | null; openAuth: (mode: "login" | "register") => void }) {
  const pathname = usePathname();
  const { open, setOpen, unread } = useChat();

  const toggleSupport = () => {
    if (!user) { openAuth("login"); return; }
    setOpen(!open);
  };

  return (
    <nav className="mobile-app-nav">
      {links.map(([href, label, Icon]) => (
        <Link className={pathname === href ? "active" : ""} href={href} key={href}>
          <Icon /><span>{t(label)}</span>
        </Link>
      ))}
      <button type="button" className={open ? "active" : ""} onClick={toggleSupport}>
        <span className="mobile-nav-icon">
          <Headphones />
          {unread > 0 && !open && <i className="mobile-nav-badge">{unread > 9 ? "9+" : unread}</i>}
        </span>
        <span>{t("Suporte")}</span>
      </button>
    </nav>
  );
}
