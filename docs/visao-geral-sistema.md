# Bingo: visão geral do sistema (site, TV, SSE, painel)

> Documento de contexto para escrever as instruções de um **novo site**.
> Montado em 25/11/2026 a partir do código do servidor (`/home/bingov1`) e dos docs do projeto.
> Onde algo **não foi verificado no código**, está marcado com *(não verificado)*.

---

## 1. As peças e como se ligam

```
                        ┌───────────────────────────────┐
                        │  PAINEL ADMIN (painel-piratex) │  ← operadores/admin configuram tudo
                        │  React + Vite                  │
                        └───────────────┬───────────────┘
                                        │ REST (JWT de admin)
                                        ▼
 ┌──────────────┐   REST + SSE   ┌──────────────────────────────┐   REST + SSE   ┌─────────────────┐
 │  SITE (web)  │ ◄────────────► │  BACKEND (bingov1-backend)   │ ◄────────────► │  TV (tela)      │
 │  site1 / 2   │   token ou pin │  NestJS · PM2 porta 3010     │      pin       │  Next.js + APK  │
 │  Next.js     │                │  PostgreSQL + Redis          │                │  Android        │
 └──────────────┘                │  backend.bingotiopatinhas.com│                └─────────────────┘
        ▲                        └──────────────────────────────┘                        ▲
        │ QR Code do bilhete (?drawId&ticketId&roomId&pin)        ▲                        │
 ┌──────┴───────┐                                                 │ REST (pin do POS)      │
 │ POS (terminal│─────────────────────────────────────────────────┘                        │
 │ de venda)    │  vende o bilhete, imprime o QR Code                     mesma sala/sorteio ┘
 └──────────────┘
```

- **O backend é o único cérebro.** Ele guarda as salas, os sorteios, os bilhetes, os jogadores, a hierarquia comercial e o dinheiro, e é ele que sorteia as bolas.
- **Site, TV e POS são só telas.** Nenhum deles tem banco de dados próprio. Todos falam com o mesmo backend, por REST para ações e por **SSE** para o tempo real.
- **O painel é a tela de administração.** Por ele os admins criam e configuram tudo no backend: salas, sorteios, PINs, afiliados, sites etc.

---

## 2. Backend (`bingov1-backend`)

- **Stack:** NestJS rodando no PM2 (`bingo-backend` na porta 3010 e `bingo-worker` na 3011). Usa PostgreSQL (TypeORM) e Redis, com cache e Pub/Sub dos eventos.
- **Endereço público:** `https://backend.bingotiopatinhas.com`, via Nginx com Certbot. **É produção.**
- **Módulos:**
  - `auth`, `hierarchy`, `bingo`, `site`, `seanless`, `telegram`, `money`, `banking`, `crm`
  - `dashboard`, `reports`, `audit`, `partner-integration`, `web-access`, `slots`, `products` e outros
- **Controladores do módulo `bingo`:**
  - `draw`, `room`, `tvapp` (TV/POS), `themetv` (tema da TV)
  - `prizes-payout`, `promote`, `room-results-draw`, `fake-bot`, `debug-sse-log`, `audit`

### Rotas que as telas usam

| Rota | Quem usa | Para quê |
|---|---|---|
| `POST /auth/player/register` · `/login` · `/refresh` | Site | Cadastro e login do jogador (JWT + refresh) |
| `POST /auth/telegram-login` | Site (PWA Telegram) | Login automático por `telegramId` |
| `POST /seanless/session/launch` · `/refresh` | Servidor de parceiro → Site | Abre o site dentro do parceiro, só a tela ao vivo |
| `POST /bingo/tvapp/next-draws` `{roomId}` | Site e TV | Próximos sorteios de uma sala |
| `GET /bingo/tvapp/resolve?pin=` | TV | Descobre a sala e a configuração a partir do PIN |
| `POST /bingo/tvapp/restart` (e `restart-room` / `-reseller` / `-global`) | Painel | Manda TVs/POS relerem a configuração e reconectarem |
| `POST /bingo/draws/{id}/tickets` `{quantity}` | Site | Compra de cartelas |
| `GET /bingo/draws/my-tickets-pos` | Site | "Meus tickets" |
| `POST /bingo/draws/check-draw-ticket` (pública) | Site `/livepos` | Confere o bilhete do POS pelo QR Code |
| `GET /bingo/realtime-sse/stream` | Site, TV, POS | **Tempo real** (ver seção 3) |
| `GET /sites/by-domain/:domain` (pública, com cache no Redis) | Front-end | Configuração do site por domínio (ver seção 7) |

---

## 3. SSE: o tempo real

**SSE (Server-Sent Events)** é uma conexão HTTP que fica aberta, e o servidor empurra eventos por ela. É **mão única**: o servidor fala e a tela só escuta. Qualquer ação (comprar, logar) vai por REST.

**Conexão:** `GET /bingo/realtime-sse/stream?...`

| Parâmetro | Quem manda | Significado |
|---|---|---|
| `pin` | TV e POS | PIN de 6 dígitos do terminal. O PIN pertence a um POS ou TV, que está ligado a um operador, que sobe na hierarquia até a **sala**. É assim que o terminal é autenticado na sala. |
| `token` | Jogador logado no site | JWT do jogador. Com ele o servidor também manda **as cartelas do jogador**. |
| `roomId` | Opcional | Escolhe a sala quando o PIN ou o token têm acesso a mais de uma. |

**Ao conectar**, o servidor manda o estado atual de uma vez:
- **`snapshot`:** sorteio em andamento (`thisDraw`), bolas já sorteadas, ganhadores de linha, quem está perto de ganhar (`topWinners`), próximos sorteios, jackpot e promoções. Esse estado fica no Redis (`bingo:room:<roomId>:state`) enquanto o sorteio corre e é apagado no fim.
- **`my_tickets`:** só para quem conectou com `token`. São as cartelas desse jogador na sala.

**Durante o sorteio** (via Redis Pub/Sub), os eventos são:

| Evento | O que significa |
|---|---|
| `draw_start` | Começou a rodada (prêmios, jackpot, limite de bola do jackpot) |
| `new_ball` | Saiu uma bola (`{number}`) |
| `top_winners` | Cartelas mais perto de ganhar (faltando 1 ou 2 números) |
| `line_winner` | Ganhador(es) de Linha 1, Linha 2 ou Bingo. Vários eventos na mesma bola significam **prêmio dividido** (`share`). |
| `jackpot_trigger_update` / `jackpot_delayed` / `jackpot_paid` | Mudança no limite do jackpot, jackpot acumulou, jackpot pago |
| `draw_finish` | Fim da rodada: resumo dos ganhadores e os próximos 10 sorteios |
| `draw_cancel` | Sorteio cancelado pelo admin |
| `next_draws` · `jackpot_info` · promoções | Atualizações para a tela de espera |

> Detalhes completos com exemplos de payload: `docs/sse-backend.md` e `docs/log-connection-sse.md` (no site1 e no site2).

---

## 4. TV (`bingo-tv-marcola`): a tela do salão

- **O que é:** tela de exibição do sorteio, para uma TV no bar, salão ou ponto de venda. **Não tem jogador, não tem login de jogador e não vende nada.**
- **Stack:** Next.js 14 na porta 3002, desenhado num palco fixo de 1920×1080. Também vira **APK Android** (pasta `android-tv`). É a migração de um app antigo em React Native (`tvapp1`).
- **Repositório:** `github.com/Doug-Costa/bingo2`, branch `tema-bingo-show-azul`.
- **Fluxo:**
  1. Na primeira vez, abre `/config` e pede IP, porta e **PIN**.
  2. Chama `GET /bingo/tvapp/resolve?pin=`, que devolve a sala e a configuração daquela TV.
  3. Salva as credenciais e vai para `/tv`.
  4. Conecta no SSE com `?pin=`. Se a conexão cair, tenta de novo com espera crescente (1s → 30s).
- **Telas:**
  - Lobby: contagem regressiva, próximas rodadas e jackpot.
  - Em jogo: bola ativa, prêmios, grade de 90 números, Top Winners.
  - Pós-sorteio: ganhadores.
  - Ciclo de estados: `LOBBY → DRAW_ACTIVE → POST_DRAW → RETURNING_TO_LOBBY`, com um vigia de 30s.
- **Tema:** controlado pelo backend (`themetv`, página "Theme TV" no painel). A TV atual usa o tema04, "Bingo Show".
- **Controle remoto:** o painel manda `restart` pelo PIN e a TV relê a configuração.

---

## 5. Site (`site1`, `site2`): o produto do jogador

- **O que é:** onde o **jogador** se cadastra, compra cartelas e acompanha o sorteio ao vivo com as **cartelas dele**.
- **Stack:** Next.js 15 + React 19 + TypeScript. Não tem banco de dados; tudo vem do backend.

| | site1 | site2 |
|---|---|---|
| Marca | Loteria I | Bingo Show |
| Mercado | Paraguai (espanhol/guarani, ₲) | Brasil (português, R$) |
| Tema | `loteriai` | `bingoshow` (azul) |
| Publicação | Vercel (projeto `bingodemo1`) | Servidor do Paraguai, PM2 `site2`, porta 3030 |
| Sala | `80b13973-…` | **Pendente:** Ferradura e Jura |

**Páginas:**
- `/` home
- `/draws` comprar cartelas
- `/live` ao vivo
- `/tickets` meus bilhetes
- `/wallet` carteira (**ainda demonstrativa**, não movimenta dinheiro)
- `/profile` perfil
- `/afiliado/ID` link de afiliado
- `/livepos` bilhete do POS

**Formas de entrar:**
1. **E-mail e senha:** cadastro e login normais.
2. **Telegram:** `?telegramId=` faz o login automático pelo PWA.
3. **Seamless (parceiro):** o parceiro chama `/seanless/session/launch` e recebe `…/live?token=JWT`. O site abre **só o ao vivo**, sem menu e sem cadastro, como se fosse parte do site do parceiro.
4. **POS / QR Code (`/livepos`):** quem comprou no terminal físico lê o QR Code e acompanha **sem cadastro**. O SSE conecta com o **PIN do POS**, e o bilhete é conferido por `check-draw-ticket`.

**Afiliado:** o afiliado vem de `?affiliate=`, de `/afiliado/ID` ou do `afiliadoid` do QR Code. Fica guardado no navegador e é enviado no cadastro. Sem nenhum desses, o cadastro usa o **afiliado padrão**.

**Configuração (no build):**
- **Tema, idioma e moeda:** `NEXT_PUBLIC_THEME`. Cada tema tem seu CSS em `app/themes/<id>.css`, e os textos são traduzidos com `t()`.
- **API e SSE:** `NEXT_PUBLIC_API_URL` / `NEXT_PUBLIC_SSE_URL`.
- **Sala e afiliado:** `NEXT_PUBLIC_ROOM_ID` / `NEXT_PUBLIC_DEFAULT_AFFILIATE`. No site2 também existe a tabela **domínio → sala + afiliado** (`NEXT_PUBLIC_SITE_DOMAINS`, `lib/site-room.ts`).

### TV × Site, lado a lado

| | TV | Site |
|---|---|---|
| Para quem | Público do salão (tela coletiva) | Jogador individual |
| Identificação | **PIN** do terminal | **Token** do jogador (ou PIN no `/livepos`) |
| Login de jogador | Não | Sim (e-mail, Telegram, seamless) |
| Vende cartelas | Não | Sim |
| Mostra cartelas | Top Winners da sala | **As cartelas do próprio jogador** (`my_tickets`) |
| Sala vem de | `tvapp/resolve` pelo PIN (backend decide) | `.env` / domínio (o site decide) |
| Tema vem de | Backend (`themetv`, no painel) | Build do site (`NEXT_PUBLIC_THEME`) |
| Formato | 1920×1080 fixo, APK Android | Responsivo (PC e celular), PWA |

---

## 6. Painel admin (`painel-piratex`)

- **Stack:** React 19 + Vite, porta 3020 em desenvolvimento. Fala com o backend por REST, com login de admin.
- **Áreas (pastas `src/…`):**
  - **admin:**
    - Empresas e hierarquia (usuários, relatórios)
    - **Afiliados**, banking, créditos, auditoria, dashboard
    - **Sites**
    - O módulo "Lotérico": PDV, **PIN**, limites, comissões, cotações, sorteios, tickets, relatórios
  - **bingo:**
    - **Salas** (`RoomsPage`), sorteios, **agenda de sorteios**, **jackpots**
    - Prêmios externos, bots fake, **tempo real**, simulador
    - **Theme TV**, integrações de parceiros
    - Relatórios: jogadores, POS, prêmios, rateio, tickets, TVs
  - Mini-apps `pos`, `tv`, `site` e `site_seamless`, que são versões de teste ou demonstração das telas dentro do painel *(não verificado o uso em produção)*.
- **Hierarquia comercial:** empresa → revendedor → … → operador → POS/TV (com PIN) → sala. *Os níveis intermediários não foram verificados no código; a regra de que o "PIN sobe a hierarquia até a sala" foi explicada pelo Ribas.*

---

## 7. Domínio → sala/afiliado (o que o Ribas pediu)

**O pedido:**
- Cada site/domínio fica **preso a uma sala**, e a autenticação passa a ser fixa por domínio.
- Existe um **afiliado padrão** para quem se cadastra sem link de afiliado.
- As salas do BR são **Ferradura** e **Jura**, e o site BR usa as duas.
- O mesmo projeto pode ter **vários domínios**.

**O que o backend JÁ tem: o módulo `sites`.**
- Tabela `site`, com:
  - `domain` (único), `active`, **`defaultAffiliateId`**, `default_language`
  - `resellerId`
  - logos, banners, popups, regras, disclaimer
  - bancos e formas de pagamento, PIX, crédito, bônus
  - flags de produto (`bingo`, `slots`, `loto`, `live`, `sportsbook`), `template`
  - links de redes sociais e suporte, `posToPrizeAffiliate`
- `GET /sites/by-domain/:domain` é **pública e tem cache**. O comentário no código diz "used by the front-end on every page load".
- É gerenciado no painel em **admin → Sites** (`SitesPage`).
- ⚠️ **A tabela `site` não tem `roomId`.** A sala do domínio ainda precisa vir do `.env` do site, ou alguém precisa adicionar esse campo no backend.

**O que existe hoje no site2:** uma tabela no `.env` (`NEXT_PUBLIC_SITE_DOMAINS`) com domínio → `roomId` + `affiliateId`, mais valores padrão. Funciona, mas **duplica** o que o backend já guarda sobre afiliado e idioma. O caminho mais limpo para um site novo:
- o afiliado padrão, o idioma, as logos e os banners vêm do **`/sites/by-domain`** (configurados no painel);
- só o **roomId** fica no `.env`, até o backend ganhar esse campo.

---

## 8. Como cada parte é autônoma

- **Projetos, processos e deploys separados:**
  - backend: PM2, porta 3010
  - painel: Vite
  - TV: Next.js na porta 3002 + APK
  - site1: Vercel
  - site2: PM2, porta 3030

  Cada um sobe, cai e é atualizado sozinho.
- **O único ponto em comum é o backend:** API REST + SSE, com PostgreSQL e Redis por trás. Nenhuma tela fala com outra tela.
- **Site e TV não guardam estado:** se reiniciar, eles reconectam e o `snapshot` do SSE devolve o estado atual do sorteio.
- **Um site novo é "só mais uma tela":**
  - não precisa mexer no backend, desde que use uma sala que já existe;
  - pode viver em outro servidor ou domínio;
  - pode ter tema, idioma e moeda próprios;
  - o que o prende ao negócio é **sala + afiliado padrão + domínio**.
- **Risco compartilhado:** se o backend cair, **todas** as telas param. O backend e o painel têm muito trabalho **sem commit** no servidor.

---

## 9. Modelo de instruções para um NOVO site (preencher)

```
NOVO SITE: <nome / marca>

Mercado e idioma: <BR pt / PY es>   Moeda: <BRL / PYG>
Domínio(s): <dominio1.com.br>, <dominio2.com.br>
Sala de cada domínio: dominio1 → <sala, UUID>   dominio2 → <sala, UUID>
Afiliado padrão: <UUID>  (cadastrar também em painel → Sites, campo defaultAffiliate)
Cadastro no painel → Sites: <sim/não> (domínio, idioma, logos, banners, revendedor)

Base de código: copiar site2 (Bingo Show) | site1 (Loteria I) | do zero
Tema/visual: <referência de imagem>, diferente de: <quais sites>
Páginas: home, sorteios, ao vivo, meus tickets, carteira, perfil, livepos, afiliado
Formas de entrada: e-mail/senha | Telegram | seamless (parceiro) | POS/QR Code
Carteira: demonstrativa | real (qual gateway/PIX?)

Onde publicar: Vercel | servidor (porta livre ≠ 3002/3010/3011/3020/3030)
HTTPS/domínio: quem configura DNS e Nginx?

Não mexer: backend, painel, Redis, Nginx, firewall, outros projetos (sem combinar)
Tela /live: só visual, não alterar lógica de SSE/cartelas
```

### Perguntas para fechar com o Ribas

1. **"Usar as duas salas" (Ferradura e Jura):** é **um domínio para cada sala**, ou o **mesmo site mostrando as duas** (o jogador escolhe a sala)?
2. Quais são os **domínios** e os **UUIDs** das salas e do afiliado padrão do BR?
3. O site deve ler a configuração de **`/sites/by-domain`** (painel → Sites) em vez do `.env`? Dá para incluir **`roomId`** na tabela `site` do backend?
4. "Para não ficar igual": cada domínio tem um **visual próprio**, ou muda só a marca (logo e banners vindos do painel)?
5. A **carteira** vai ser real? Com qual provedor de pagamento (a tabela `site` tem `bancoProvider`, `payments` e `pix`)?
