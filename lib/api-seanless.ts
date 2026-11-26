// ── Bootstrap da sessão Seamless (parceiros externos) ──────────────────────
//
// Fluxo completo:
//   1. O parceiro chama, no SEU backend, `POST /seanless/session/launch`
//      (assinado por HMAC). O backend responde com um `launchUrl` do tipo
//      `https://SEU_DOMINIO/live?token=<JWT>`.
//   2. O parceiro abre esse `launchUrl` no navegador do jogador (ou embutido
//      num iframe).
//   3. O `AppProvider` (components/app-provider.tsx) detecta o `?token=` em
//      `/live` e chama `loginFromSeamlessToken`, que loga automaticamente via
//      `seamlessLogin` e sempre remove o token da barra de endereço (ele não
//      deve persistir no histórico/referrer). A partir daí o site entra em
//      "modo seamless": sem header, sem menu, sem rodapé — só o jogo ao vivo.
//   4. Enquanto a sessão for seamless (`bingo_is_seamless` no localStorage),
//      qualquer recarregamento de `/live` (mesmo sem token na URL) continua
//      travado nesse modo, e o `AppProvider` redireciona de volta para
//      `/live` caso alguém tente abrir outra rota.
//
// O token fica em `localStorage`, no mesmo lugar de qualquer outra sessão do
// site. Isso é seguro para o caso de uso (iframe carregando o PRÓPRIO
// domínio do site) porque o storage pertence à origem do iframe, não à
// origem do parceiro — não é armazenamento "de terceiro" nem fica visível
// para a página que o embutiu.

import { seamlessLogin } from './api';
import type { AuthData } from './types';
import { t } from './i18n';

export type SeamlessLoginResult = { ok: true; auth: AuthData } | { ok: false; message: string };

const GENERIC_ERROR = t('Link de acesso inválido ou expirado. Solicite um novo link ao operador.');

/**
 * Consome o `?token=` de um launchUrl Seamless. Sempre limpa o parâmetro da
 * barra de endereço ao final, com sucesso ou falha.
 */
export async function loginFromSeamlessToken(token: string): Promise<SeamlessLoginResult> {
  try {
    const auth = await seamlessLogin(token);
    return { ok: true, auth };
  } catch {
    return { ok: false, message: GENERIC_ERROR };
  } finally {
    const url = new URL(window.location.href);
    url.searchParams.delete('token');
    window.history.replaceState({}, '', url.toString());
  }
}
