

https://seusite.com/afiliado/ID_DO_AFILIADO

https://seusite.com/?affiliate=ID_DO_AFILIADO

## 🔐 Métodos de Autenticação

### A. Login com e‑mail e senha

- **Registro**: `POST /api/auth/player/register`
- **Login**: `POST /api/auth/player/login` → retorna `access_token`, `refresh_token` e dados do player.
- **Refresh**: `POST /api/auth/player/refresh` → envia `refresh_token` e recebe novos tokens.

### B. Login via Telegram (PWA)

Quando o Telegram abre a URL com `?telegramId=...`, o frontend chama `POST /api/auth/telegram-login` com `{ telegramId }` e autentica automaticamente.

### C. Integração Seamless (parceiros)

- **Iniciar sessão**: `POST /seanless/session/launch` (chamado pelo servidor do parceiro com assinatura HMAC).
  - Gera `sessionToken` (JWT) e `refreshToken`.
  - Retorna `launchUrl` no formato **`https://SEU_DOMINIO/live?token=<JWT>`** — essa é a
    única URL que deve ser entregue ao parceiro (para abrir em nova aba ou dentro de um
    `<iframe>`; o storage do token é isolado por origem, então funciona normalmente mesmo
    embutido).
- **Refresh**: `POST /seanless/session/refresh` – usado pelo frontend para renovar tokens Seamless.
- Ao carregar `/live?token=...`, o `AppProvider` (`components/app-provider.tsx` +
  `lib/api-seanless.ts`) decodifica o JWT, loga automaticamente, guarda a sessão em
  `localStorage` e remove o `token` da barra de endereço. A partir daí o site entra em
  **modo seamless**: sem header, sem menu inferior, sem rodapé e sem modal de
  login/registro — apenas a tela de bingo ao vivo (`/live`) fica acessível; qualquer
  tentativa de navegar para outra rota é redirecionada de volta. Modais próprios da
  página ao vivo (ex.: compra de cartelas) continuam funcionando normalmente. Esse modo
  persiste em recarregamentos (`bingo_is_seamless` no `localStorage`) até o usuário sair
  ou o refresh token expirar.
- Um token Seamless colado em qualquer outra rota (ex.: `/`) é ignorado — só é aceito em
  `/live`, para impedir que a sessão do parceiro acabe expondo o site completo.

### D. Link de Afiliado

O sistema captura o parâmetro `?affiliate=...` e o associa ao jogador no registro.