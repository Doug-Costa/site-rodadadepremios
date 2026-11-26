# site2 — contexto do projeto

Site web novo do **Loteria'i**, em **português**, baseado no site atual (`site1`).
É puramente um site (Next.js), sem app Android.

Acesso ao servidor: ver `ACESSO.local.md` (fora do git).

---

## 1. Onde fica cada coisa

| | Local (Windows) | Servidor do Paraguay |
|---|---|---|
| **site2** (este projeto) | `H:\site2` (vazio por enquanto) | `/home/bingov1/site2` (vazio por enquanto) |
| **site1** (site de referência) | — | `/home/bingov1/site1` |

Servidor: `bingov1@187.41.107.138` (Linux). Node é instalado pelo nvm, na versão
**v20.20.2**. Se o comando `node` não for encontrado numa sessão SSH, rode
`source ~/.nvm/nvm.sh` antes.

---

## 2. O site de referência: `site1`

- **Nome no `package.json`:** `bingo-show-web` 1.0.0
- **Stack:** Next.js 15 (App Router), React 19, TypeScript, `lucide-react`, `jwt-decode`, `@vercel/analytics`.
- **Estado no servidor:** parado. O último build é de 11/11.
- **Publicação:**
  - O Nginx do servidor **não** serve o site1; ele só tem o backend (porta 3010).
  - A pasta `.vercel` aponta para o projeto Vercel `bingodemo1`, então o site1 deve estar publicado pela Vercel.
- **Git:** a pasta `.git` existe, mas o git diz que ela não é um repositório (deve estar quebrada). Não há remote conhecido.

### Páginas (`app/`)
| Rota | O que é |
|---|---|
| `/` | home (`components/home-page.tsx`, `loteriai-hero.tsx`) |
| `/draws` | lista de sorteios |
| `/live` | bingo ao vivo, com SSE. **Essa tela está "perfeita"; não alterar partes indesejadas** (TAREFAS.md) |
| `/livepos` | pós-sorteio (ver `docs/livepos.md`) |
| `/tickets` | meus tickets |
| `/wallet` | carteira |
| `/profile` | perfil |
| `/afiliado/[affiliateId]` | link de afiliado |
| `/api/next-draws`, `/api/check-draw-ticket` | rotas de API internas |

### Peças principais
- `components/app-provider.tsx`: sessão, login e modo seamless.
- `components/header.tsx`, `mobile-nav.tsx`, `site-footer.tsx`, `inner-shell.tsx`: o layout.
- `components/live-buy-modal.tsx`: compra de cartelas no ao vivo.
- `components/auth-modal.tsx`, `chat-widget.tsx`, `countdown.tsx`, `draw-list.tsx`, `pwa-experience.tsx`.
- `lib/api.ts`, `lib/api-seanless.ts`, `lib/api-telegram.ts`, `lib/types.ts`, `lib/mock.ts`.
- `lib/theme.ts`: o tema é escolhido no build por `NEXT_PUBLIC_THEME` (`default` | `loteriai`).
  - Cada tema define nome, logo, cor do PWA, idioma, locale e moeda.
  - O CSS de cada tema fica em `app/themes/<id>.css`, todo dentro de `html[data-theme="<id>"]`.
- `lib/i18n.ts`: o português é a chave, e `t("Texto")` traduz para o idioma do tema.
  - Também tem `tf()`, para interpolação, e `money()`, para a moeda: BRL → `R$ 1.234,56`, PYG → `₲ 1.234`.
- `public/assets/loteriai/`: a arte do Loteria'i.
  - Logos: `logo-horizontal`, `logo-loteriai-md`.
  - Bandeira: `guirlanda-*`, `faixa-*`, `asa-*`.
  - Objetos: `nanduti`, `harpa`, `lapacho`, `guampa-terere`, `globo`, `trofeu`, `moedas-guarani`, `pote-premio`, `trevo`, `ferradura`, `ampulheta`.
- `docs/`: `sse-backend.md`, `log-connection-sse.md`, `livepos.md`, `tarefa.md`. **Ler antes de mexer no ao vivo.**
- `TAREFAS.md`: pendências.
  - Avisar quando o prêmio for **DIVIDIDO**: vários eventos `line_winner` na mesma bola, com o `prizeAmount` já dividido; no `draw_finish`, `winners[].share`.
  - Regras do **Jackpot** (`draw_start` / `jackpot_trigger_update`).

### Variáveis de ambiente (`.env` / `.env.local`)
```
NEXT_PUBLIC_API_URL=https://backend.bingotiopatinhas.com
NEXT_PUBLIC_SSE_URL=https://backend.bingotiopatinhas.com
NEXT_PUBLIC_ROOM_ID=80b13973-e1b3-4149-9d89-4eb18e91d053
NEXT_PUBLIC_SITE_NAME=Bingo Show
NEXT_PUBLIC_SSE_DEMO_MODE=false
NEXT_PUBLIC_THEME=loteriai
NEXT_PUBLIC_DEFAULT_AFFILIATE=...      (ver no servidor)
NEXT_PUBLIC_CRM_CHANNEL_TOKEN=...      (token do webchat do CRM, opcional)
```
No site1, o tema `loteriai` está em **espanhol e guarani**. O site2 vai ser em **português**,
então ele precisa usar `language: "pt"` e a moeda certa no tema, ou ter um tema próprio
em `lib/theme.ts`.

### Autenticação (do README do site1)
- E-mail e senha:
  - `POST /api/auth/player/register`
  - `POST /api/auth/player/login`, que devolve `access_token` e `refresh_token`
  - `POST /api/auth/player/refresh`
- Telegram (PWA): `?telegramId=...` → `POST /api/auth/telegram-login`.
- Seamless (parceiros):
  - O servidor do parceiro chama `POST /seanless/session/launch` (HMAC) e recebe `https://DOMINIO/live?token=<JWT>`.
  - Com o token, o site fica só no `/live`: sem header, sem menu e sem login.
  - O refresh é `POST /seanless/session/refresh`.
- Afiliado: `/afiliado/ID` ou `?affiliate=ID`, gravado no registro do jogador.

---

## 3. O resto do servidor (não mexer sem combinar)

Pastas em `/home/bingov1`:

| Pasta | O que é |
|---|---|
| `bingov1-backend` | **backend (NestJS)**, rodando no PM2 na porta 3010. É a API, o SSE e o PIN das TVs. Atende `backend.bingotiopatinhas.com` via Nginx e Certbot. **Produção.** |
| `painel-piratex` | painel administrativo (Vite, porta 3020 em dev) |
| `bingo-tv-marcola` | app da TV (Next.js, porta 3002), com o tema Bingo Show Azul. Repositório: `github.com/Doug-Costa/bingo2`, branch `tema-bingo-show-azul` |
| `bingo-tv` | cópia antiga da TV |
| `site1` | o site de referência (acima) |
| `site2` | **este projeto** |
| `teste` | protótipos de loteria |
| `android-build` | SDK, JDK e Gradle para gerar o APK da TV |
| `*-backup-*`, `backup-fontes` | backups manuais |

Cuidados:
- **Não alterar** o backend, o painel, o Redis, o Nginx, o firewall nem os outros projetos sem confirmação.
- Antes de qualquer `npm install`, `npm run build`, PM2 ou Docker no servidor, pedir confirmação.
- O backend e o painel têm muito trabalho **sem commit** no servidor.
- O Redis escuta em `0.0.0.0` (aberto para a internet, mas com senha).

---

## 4. Como começar o site2 (sugestão)

Copiar o site1 sem as pastas geradas e sem segredos, rodando no servidor:
```bash
cd /home/bingov1
rsync -a --exclude node_modules --exclude .next --exclude .git --exclude .vercel \
      --exclude '.env*' site1/ site2/
```
Depois, criar o `.env.local` do site2 com as variáveis da seção 2 e com o tema e o idioma em português.

Ou começar do zero em `H:\site2`, usando o site1 só como referência. Nesse caso, copie a
arte de `site1/public/assets/loteriai/` e leia `site1/docs/` para o SSE.

Rodar localmente: `npm install` → `npm run dev` (porta 3000 por padrão; escolha uma porta
livre, porque 3002, 3010 e 3020 já são usadas por outros projetos no servidor).

---

## 5. Sala e afiliado por domínio (pedido do Ribas, 25/11)

- O site2 é o site do **Brasil**. As salas do Brasil são **Ferradura** e **Jura**; a sala do `.env` herdada do site1 (`80b13973-…`) é a do **Paraguai** e precisa ser trocada.
- Cada domínio fica preso a uma sala e a um **afiliado padrão** (quem se cadastra sem link de afiliado entra nele). Um mesmo build atende vários domínios.
- Código: `lib/site-room.ts`. Configuração no `.env.local`:
  ```
  NEXT_PUBLIC_ROOM_ID=<sala padrão>            # usada por domínios fora da lista
  NEXT_PUBLIC_DEFAULT_AFFILIATE=<afiliado padrão>
  NEXT_PUBLIC_SITE_DOMAINS={"dominio1.com.br":{"roomId":"<uuid>","affiliateId":"<uuid>"},"dominio2.com.br":{"roomId":"<uuid>","affiliateId":"<uuid>"}}
  ```
- Parâmetros de URL continuam por cima: `?roomId=` do QR Code em `/livepos`, `?affiliate=` / `/afiliado/ID` no cadastro.
- Como é `NEXT_PUBLIC_*`, mudar o `.env.local` exige novo `npm run build` + `pm2 restart site2`.

## 6. Publicação no servidor

- PM2: processo `site2`, porta 3030 (`http://187.41.107.138:3030`). Ainda **sem** `pm2 save`.
- Atualização: build em `~/site2-staging`, depois troca de pasta e `pm2 restart site2`. A versão anterior fica em `~/site2-anterior`.
