import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./themes/loteriai.css";
import "./themes/bingoshow.css";
import "./themes/bingoshow-live.css";
import "./themes/bingoshow-pages.css";
import { AppProvider } from "@/components/app-provider";
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { theme } from "@/lib/theme";

// URL pública do site (ex.: https://bingoshow.com.br). Necessária para a prévia de link (og:image)
// ter endereço absoluto; sem ela, a imagem de prévia fica de fora.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

export const metadata: Metadata = {
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: { default: theme.siteName, template: `%s | ${theme.siteName}` },
  description: theme.description,
  ...(theme.brand ? { icons: { icon: theme.brand.favicon, apple: theme.brand.apple } } : {}),
  openGraph: {
    type: "website",
    siteName: theme.siteName,
    title: theme.siteName,
    description: theme.description,
    locale: theme.htmlLang.replace("-", "_"),
    ...(theme.brand && SITE_URL ? { images: [{ url: theme.brand.og, width: 1200, height: 630, alt: theme.siteName }] } : {}),
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: theme.statusBarStyle, title: theme.appName }
};

export const viewport: Viewport = { themeColor: theme.themeColor, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={theme.htmlLang} data-theme={theme.id}>
      {theme.fontsHref && <head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href={theme.fontsHref} /></head>}
      <body><AppProvider>{children}</AppProvider>  <SpeedInsights/>  <Analytics /> </body>
    </html>
  );
}
