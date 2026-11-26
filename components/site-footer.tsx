import { theme } from "@/lib/theme";
import { t } from "@/lib/i18n";

export function SiteFooter() {
  if (theme.id === "loteriai") {
    return <footer id="contato">{theme.logo ? <img className="footer-logo-img" src="/assets/loteriai/logo-horizontal.webp" alt={theme.siteName} /> : <strong className="footer-logo">LOTERIA <em>I</em></strong>}<p>{t("Jogue com responsabilidade. Proibido para menores de 18 anos.")}</p><small>© 2026 {theme.siteName}. {t("Todos os direitos reservados.")}</small></footer>;
  }
  const words = theme.siteName.toUpperCase().split(" ");
  const logo = theme.logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className="footer-logo-img" src={theme.logo} alt={theme.siteName} />
    : <strong className="footer-logo">{words.slice(0, -1).join(" ")} <em>{words.at(-1)}</em></strong>;
  return <footer id="contato">{logo}<p>{t("Jogue com responsabilidade. Proibido para menores de 18 anos.")}</p><small>© 2026 {theme.siteName}. {t("Todos os direitos reservados.")}</small></footer>;
}
