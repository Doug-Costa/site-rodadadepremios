import { Header } from "./header";
import { AuthModal } from "./auth-modal";
import { SiteFooter } from "./site-footer";
// `seamless` esconde header, rodapé e o modal de login/registro — usado
// quando o site é aberto via token direto de parceiro (ver /live e
// components/app-provider.tsx), onde não deve existir navegação nem forma
// de trocar de conta.
export function InnerShell({ children, live = false, seamless = false }: { children: React.ReactNode; live?: boolean; seamless?: boolean }) {
  return <><div className={live ? "ambient live-ambient" : "ambient"}><i /><i /><i /></div><main className="site-shell">{!seamless && <Header />}{children}{!seamless && <SiteFooter />}</main>{!seamless && <AuthModal />}</>;
}
