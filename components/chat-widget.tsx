"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Headphones, Send, Sparkles, X } from "lucide-react";
import type { AuthData } from "@/lib/types";
import { connectPlayerStream, sendChatMessage } from "@/lib/api";
import { t } from "@/lib/i18n";

type ChatMessage = {
  id: string;
  senderType: "player" | "ia" | "user";
  textoMsg: string;
  createdAt: string;
};

type ChatContextValue = {
  balance: number | null;
  connected: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  unread: number;
  messages: ChatMessage[];
  sending: boolean;
  send: (text: string) => Promise<void>;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChat() {
  const value = useContext(ChatContext);
  if (!value) throw new Error("useChat must be used inside ChatProvider");
  return value;
}

/**
 * Dono da conexão SSE única do jogador (`GET /player/stream`, backend). Uma
 * conexão por sessão logada, com reconexão automática — ver
 * `connectPlayerStream` em `lib/api.ts`. Saldo e chat entram pela mesma
 * conexão; ver docs-prod/hierarchy.md (backend) para o contrato completo.
 */
export function ChatProvider({ user, children }: { user: AuthData | null; children: React.ReactNode }) {
  const [balance, setBalance] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const [open, setOpenState] = useState(false);
  const [unread, setUnread] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (!user) {
      setBalance(null);
      setConnected(false);
      setMessages([]);
      setUnread(0);
      return;
    }
    setBalance(Number(user.balance ?? 0));

    const close = connectPlayerStream({
      onOpen: () => setConnected(true),
      onClose: () => setConnected(false),
      onBalance: (bal) => setBalance(bal),
      onMessage: (msg) => {
        // Ecoa a própria mensagem do jogador também — o widget já mostra a
        // mensagem otimisticamente ao enviar, então ignora o eco para não
        // duplicar a bolha na tela.
        if (msg?.senderType === "player") return;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        if (!openRef.current) setUnread((n) => n + 1);
      },
    });

    return close;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.playerId]);

  const setOpen = (next: boolean) => {
    setOpenState(next);
    if (next) setUnread(0);
  };

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      senderType: "player",
      textoMsg: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    try {
      await sendChatMessage(trimmed);
    } catch {
      // Mantém a bolha otimista mesmo se a request falhar — evita perder o
      // texto que a pessoa digitou; ela pode tentar reenviar.
    } finally {
      setSending(false);
    }
  };

  return (
    <ChatContext.Provider value={{ balance, connected, open, setOpen, unread, messages, sending, send }}>
      {children}
      {user && <ChatWidget />}
    </ChatContext.Provider>
  );
}

function ChatWidget() {
  const { open, setOpen, messages, sending, send, connected, unread } = useChat();
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    send(text);
    setText("");
  };

  return (
    <>
      <button
        className="chat-launcher"
        onClick={() => setOpen(!open)}
        aria-label={t("Suporte")}
      >
        <Headphones />
        {unread > 0 && !open && <span className="chat-badge">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <section className="chat-panel">
          <header>
            <span>
              <Headphones /> {t("Suporte")}
              <i className={connected ? "chat-dot on" : "chat-dot"} title={connected ? t("Conectado") : t("Reconectando...")} />
            </span>
            <button onClick={() => setOpen(false)} aria-label={t("Fechar")}><X /></button>
          </header>

          <div className="chat-messages" ref={listRef}>
            {messages.length === 0 ? (
              <p className="chat-empty">{t("Manda sua dúvida — nossa equipe (ou a IA) responde por aqui. 😊")}</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className={`chat-msg ${m.senderType}`}>
                  {m.senderType === "ia" && <small><Sparkles size={11} /> {t("Assistente")}</small>}
                  {m.senderType === "user" && <small>{t("Atendente")}</small>}
                  <p>{m.textoMsg}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={submit}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("Digite sua mensagem...")}
              maxLength={4000}
            />
            <button type="submit" disabled={sending || !text.trim()} aria-label={t("Enviar")}><Send /></button>
          </form>
        </section>
      )}
    </>
  );
}
