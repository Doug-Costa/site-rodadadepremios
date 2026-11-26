// Sala (room) e afiliado padrão por domínio.
//
// Um mesmo build do site pode atender vários domínios, cada um preso a uma
// sala do backend e a um afiliado padrão (quem se cadastra sem link de
// afiliado entra nele). Configuração no .env:
//
//   NEXT_PUBLIC_SITE_DOMAINS={"bingoferradura.com.br":{"roomId":"<uuid>","affiliateId":"<uuid>"},"bingojura.com.br":{"roomId":"<uuid>","affiliateId":"<uuid>"}}
//
// - O domínio é comparado sem "www." e sem porta.
// - Domínio fora da lista (ou localhost) usa NEXT_PUBLIC_ROOM_ID e
//   NEXT_PUBLIC_DEFAULT_AFFILIATE.
// - Parâmetros da URL continuam valendo por cima disto (ex.: ?roomId= do QR
//   Code do POS em /livepos, ?affiliate= ou /afiliado/ID no cadastro).

export type SiteRoom = { roomId: string; affiliateId: string };

type DomainMap = Record<string, Partial<SiteRoom>>;

const FALLBACK: SiteRoom = {
  roomId: process.env.NEXT_PUBLIC_ROOM_ID || "",
  affiliateId: process.env.NEXT_PUBLIC_DEFAULT_AFFILIATE || "",
};

function parseDomains(raw: string | undefined): DomainMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as DomainMap;
    const out: DomainMap = {};
    for (const [domain, cfg] of Object.entries(parsed || {})) out[normalizeHost(domain)] = cfg || {};
    return out;
  } catch {
    console.error("NEXT_PUBLIC_SITE_DOMAINS inválido: esperado um JSON {\"dominio\":{\"roomId\":\"...\",\"affiliateId\":\"...\"}}");
    return {};
  }
}

const DOMAINS = parseDomains(process.env.NEXT_PUBLIC_SITE_DOMAINS);

export function normalizeHost(host: string | null | undefined): string {
  return String(host || "").trim().toLowerCase().split(",")[0].trim().replace(/:\d+$/, "").replace(/^www\./, "");
}

/** Sala e afiliado padrão do domínio informado (servidor: header Host; navegador: location.hostname). */
export function siteRoomFor(host: string | null | undefined): SiteRoom {
  const cfg = DOMAINS[normalizeHost(host)];
  return {
    roomId: cfg?.roomId || FALLBACK.roomId,
    affiliateId: cfg?.affiliateId || FALLBACK.affiliateId,
  };
}

/** Versão para componentes do navegador. */
export function siteRoom(): SiteRoom {
  return siteRoomFor(typeof window !== "undefined" ? window.location.hostname : "");
}
