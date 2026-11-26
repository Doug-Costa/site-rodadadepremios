// Tema visual do site, escolhido em build por NEXT_PUBLIC_THEME.
//
//   NEXT_PUBLIC_THEME=default   -> visual original "Bingo Show" (padrão)
//   NEXT_PUBLIC_THEME=loteriai  -> tema "Loteria I" (marfim/dourado/Paraguai)
//   NEXT_PUBLIC_THEME=bingoshow -> tema "Bingo Show" azul e azul claro (site2)
//
// O CSS de cada tema fica em app/themes/<id>.css e é todo escopado em
// html[data-theme="<id>"], então importar todos os arquivos é seguro: só o
// tema ativo casa com os seletores. Aqui ficam apenas os dados de marca que
// o CSS não consegue trocar (nome, logo, cor da barra do sistema/PWA).

export type ThemeId = "default" | "loteriai" | "bingoshow";

export type ThemeConfig = {
  id: ThemeId;
  siteName: string;
  /** Nome com artigo para frases ("do Bingo Show", "da Rodada Prêmio"). Padrão: "do " + siteName. */
  siteNameWithArticle?: string;
  appName: string;
  tagline: string;
  /** Cor da barra de status / título do PWA. */
  themeColor: string;
  /** Fundo do splash nativo do PWA. */
  background: string;
  /** Logo em imagem; null usa o logo em texto original. */
  logo: string | null;
  statusBarStyle: "default" | "black" | "black-translucent";
  /** Fontes extras do Google Fonts carregadas no <head>. */
  fontsHref: string | null;
  /** Idioma dos textos (ver lib/i18n.ts) e atributo lang do <html>. */
  language: "pt" | "es";
  htmlLang: string;
  /** Locale usado para datas/horas (toLocaleString). */
  locale: string;
  /** Moeda exibida: BRL = "R$ 1.234,56" | PYG = "₲ 1.234" (guarani não tem centavos). */
  currency: "BRL" | "PYG";
  description: string;
  /**
   * Arquivos de marca gerados por design/gerar-marca.py (nomes com versão para
   * não reaproveitar cache antigo). Sem `brand`, usa os ícones SVG genéricos.
   */
  brand?: { favicon: string; icon192: string; icon512: string; maskable: string; apple: string; og: string };
};

const THEMES: Record<ThemeId, ThemeConfig> = {
  default: {
    id: "default",
    siteName: "Bingo Show",
    appName: "Bingo ao Vivo",
    tagline: "Sua sorte, nosso bingo.",
    themeColor: "#061b54",
    background: "#020716",
    logo: null,
    statusBarStyle: "black-translucent",
    fontsHref: null,
    language: "pt",
    htmlLang: "pt-BR",
    locale: "pt-BR",
    currency: "BRL",
    description: "Bingo online com sorteios ao vivo e prêmios incríveis.",
  },
  loteriai: {
    id: "loteriai",
    siteName: "Loteria I",
    appName: "Loteria I",
    tagline: "¡Bueno, bonito y barato!",
    themeColor: "#0b2a6b",
    background: "#f8ecc8",
    logo: "/assets/loteriai/logo-loteriai-md.webp",
    statusBarStyle: "black",
    fontsHref: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;700;800&family=Nunito:wght@500;600;700;800;900&display=swap",
    language: "es",
    htmlLang: "es-PY",
    // -u-hc-h23: relógio 24h ("16:00"), como é usado no Paraguai, em vez de "04:00 p. m.".
    locale: "es-PY-u-hc-h23",
    currency: "PYG",
    description: "Bingo online del Paraguay con sorteos en vivo y grandes premios.",
  },
  bingoshow: {
    id: "bingoshow",
    siteName: "Bingo Show",
    appName: "Bingo Show",
    tagline: "A sorte te espera!",
    themeColor: "#0b3fb3",
    background: "#0a3aa8",
    logo: null,
    statusBarStyle: "black-translucent",
    fontsHref: "https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;700;800;900&display=swap",
    language: "pt",
    htmlLang: "pt-BR",
    locale: "pt-BR",
    currency: "BRL",
    description: "Bingo online com sorteios ao vivo e prêmios incríveis.",
    brand: {
      favicon: "/brand/bingoshow/favicon-v1.ico",
      icon192: "/brand/bingoshow/icon-192-v1.png",
      icon512: "/brand/bingoshow/icon-512-v1.png",
      maskable: "/brand/bingoshow/maskable-512-v1.png",
      apple: "/brand/bingoshow/apple-touch-v1.png",
      og: "/brand/bingoshow/og-v1.png",
    },
  },
};

const ENV_THEME = process.env.NEXT_PUBLIC_THEME;
export const THEME_ID: ThemeId = ENV_THEME === "loteriai" || ENV_THEME === "bingoshow" ? ENV_THEME : "default";

// Marca (NEXT_PUBLIC_BRAND): troca só a identidade (nome, logo, ícones, textos)
// por cima do visual do tema. Ex.: Rodada Prêmio = visual "bingoshow" + marca "rodadapremio".
// Comportamento (SSE, compra, cartelas, sala, afiliado) não depende da marca.
const BRANDS: Record<string, Partial<ThemeConfig>> = {
  rodadapremio: {
    siteName: "Rodada Prêmio",
    siteNameWithArticle: "da Rodada Prêmio",
    appName: "Rodada Prêmio",
    tagline: "A sorte te espera!",
    logo: "/brand/rodadapremio/logo-v1.webp",
    description: "Bingo online com sorteios ao vivo e prêmios incríveis.",
    brand: {
      favicon: "/brand/rodadapremio/favicon-v1.ico",
      icon192: "/brand/rodadapremio/icon-192-v1.png",
      icon512: "/brand/rodadapremio/icon-512-v1.png",
      maskable: "/brand/rodadapremio/maskable-512-v1.png",
      apple: "/brand/rodadapremio/apple-touch-v1.png",
      og: "/brand/rodadapremio/og-v1.png",
    },
  },
};
export const BRAND_ID = process.env.NEXT_PUBLIC_BRAND && BRANDS[process.env.NEXT_PUBLIC_BRAND] ? process.env.NEXT_PUBLIC_BRAND : THEME_ID;
export const theme: ThemeConfig = { ...THEMES[THEME_ID], ...(BRANDS[BRAND_ID] || {}) };
