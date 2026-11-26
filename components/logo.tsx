import Link from "next/link";
import { theme } from "@/lib/theme";
import { t } from "@/lib/i18n";

// Selo "BINGO SHOW" do tema bingoshow (placa azul com luzes, faixa vermelha e estrelas).
export function BrandBadge({ large = false }: { large?: boolean }) {
  return (
    <span className={large ? "bs-badge bs-badge-lg" : "bs-badge"}>
      <i className="bs-badge-star l">★</i>
      <span className="bs-badge-plate"><strong>BINGO</strong><em>SHOW</em></span>
      <i className="bs-badge-star r">★</i>
    </span>
  );
}

export function Logo() {
  if (theme.logo) {
    return (
      <Link className="brand brand-image" href="/" aria-label={`${theme.siteName} - ${t("início")}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={theme.logo} alt={theme.siteName} width={520} height={483} />
      </Link>
    );
  }
  if (theme.id === "bingoshow") {
    return <Link className="brand brand-badge" href="/" aria-label={`${theme.siteName} - ${t("início")}`}><BrandBadge /></Link>;
  }
  return (
    <Link className="brand" href="/" aria-label="Bingo Show - início">
      <span className="brand-star">★</span>
      <span className="brand-lines">
        <strong>BINGO</strong>
        <em>SHOW</em>
      </span>
      <span className="brand-star right">★</span>
    </Link>
  );
}
