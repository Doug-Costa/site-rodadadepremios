# Relatório: sites para a apresentação do Mellow (25/11/2026)

**Resumo:** o site2 (Bingo Show azul) passou na parte técnica do gate: SSE, snapshot, reconexão, próximos sorteios, cartelas, ganhadores, estado zero, build e typecheck. Ele **não está aprovado para cópia** porque faltam 3 dados externos (seção 1). O site3 (Rodada Prêmio) **não foi criado como projeto**, como o prompt manda, mas a marca já está pronta e testada no mesmo código (seção 4). Renomear pastas, mexer no Nginx e limpar o servidor também esperam o gate.

---

## 1. ⛔ Bloqueios: dados que faltam (não inventei nenhum)

| # | Dado | Por que bloqueia | Evidência |
|---|---|---|---|
| 1 | **UUID da sala do Bingo Show** (Ferradura ou Jura) | Sem ele o site não mostra sorteios. A sala que estava configurada (`80b13973-…`) é a **do site1/Paraguai** e mostrava sorteios em guarani formatados como R$. Deixei a sala vazia de propósito, e o site responde "Sala deste site ainda não configurada". | `.env.local` (comentado); `GET /api/next-draws` → 503 com essa mensagem |
| 2 | **Qual logo do Mellow é a do Bingo Show** | Na máquina só encontrei `bingo-show-logo-tema-ouro.png` (dourada, com patinhas) e `Premium Bingo Show Paraguay Logo.png` (escrito "PARAGUAY"). Nenhuma é claramente a do BR azul. Por enquanto o site usa o selo CSS "BINGO SHOW". | `C:\Users\Douglas\Downloads` |
| 3 | **Conta de teste no backend real** | Para validar login, cadastro e compra de verdade, e o SSE real com token. Não testei com dados reais de jogador. | — |
| 4 | Afiliado padrão BR e domínio final | Afiliado: cadastro sem link fica sem afiliado. Domínio: sem `NEXT_PUBLIC_SITE_URL` não há imagem de prévia de link (og:image). | `.env.local` |

**Como destravar (depois de ter os dados):** preencher `NEXT_PUBLIC_ROOM_ID` (e `DEFAULT_AFFILIATE` / `SITE_URL`) no `.env.local` do servidor, rodar o build e `pm2 restart site2`. Para a logo, rodar `python design/gerar-marca.py <logo.png> public/brand/bingoshow --versao v2`, trocar `v1` por `v2` em `lib/theme.ts` e trocar o selo do header pela imagem (`theme.logo`).

---

## 2. Gate do site2

| Item | Status | Como foi verificado |
|---|---|---|
| Build | ✅ | `next build` local e no servidor |
| Typecheck | ✅ | `tsc --noEmit` |
| Lint | ⚠️ não configurado | ESLint não está instalado no projeto (já não estava no site1). Não instalei ferramenta nova no meio da entrega. |
| Home | ✅ | Sem dados fictícios (ver seção 3) |
| Login / cadastro / compra | ⏳ bloqueio 3 | Código intacto; falta conta real |
| `/live`: SSE conecta e reconecta | ✅ | 31/31 testes com backend falso (seção 5) |
| Snapshot recupera estado | ✅ | Bola atual, bolas, Top Winners, linhas ganhas, cartelas, jackpot |
| Next Draws | ✅ | Número real, ordem por horário, filtra passados, sem `Invalid Date`, valores em R$ |
| Cartelas condicionais (máx. 4) | ✅ | 4 em destaque + "Ver todas (N)"; some sem cartelas |
| Ganhadores (dividido, sem repetir) | ✅ | 2 `line_winner` na mesma bola → 1 modal "PRÊMIO DIVIDIDO" |
| Estado zero | ✅ | Sem sorteio, sem cartela, sem ganhador, sem conexão |
| `/livepos` | ✅ | PIN e sala do QR no SSE; 3 estados do modal |
| Logo do Mellow | ⏳ bloqueio 2 | — |
| Cache sem identidade antiga | ✅ | Seção 6 |
| Desktop e mobile | ✅ | Capturas 1440px e 520px |
| Erros no console | ✅ | Nenhum nos testes |

---

## 3. O que mudou no site2 (commits `a25d346` e `e8d43db`, tag `site2-validado-tecnico`)

**SSE** (`lib/sse-stream.ts`, usado por `/live` e `/livepos`)
- Antes: se o servidor fechasse ou recusasse a conexão, o navegador desistia, e a tela ficava em "Conexão interrompida" até alguém recarregar à mão.
- Agora:
  - reconexão com espera crescente de 1s → 30s (a mesma regra da TV);
  - uma conexão por vez;
  - reconecta na hora ao voltar para a aba ou quando a rede volta;
  - o `snapshot` reconcilia o estado.
- Os nomes e payloads dos eventos **não mudaram**.
- O `ping` não escreve mais no console em produção.
- A conexão só reabre quando a credencial muda, não a cada atualização de saldo.
- `next_draws` e `draw_finish` atualizam na hora o botão "Comprar ticket".

**Dados reais, nada inventado**
- A bola de cada sorteio mostra o número real (`incrementalId`, ex.: #363).
- "Prêmio acumulado R$ 25.000,00" (inventado) virou **"Prêmio do sorteio #N"**, com o valor real do próximo sorteio, ou "Em breve".
- "Últimos ganhadores" (nomes inventados) virou **"Como jogar"**. O backend não tem rota pública de ganhadores (`room-results` exige login de admin).
- `/draws`: saíram "Sala Ouro" e as bolas 11/30/65/90 fixas.
- `/api/next-draws` deixou de ter cache próprio (o backend já guarda 30s no Redis; eram até 60s de atraso).
- Sem sala configurada, o site **não usa a sala de outro site nem mock**.

**Marca separada do comportamento**
- `NEXT_PUBLIC_BRAND` troca nome, logo, ícones e textos por cima do visual. Site2 = marca padrão; site3 = `rodadapremio`.
- Favicon, ícones PWA (incluindo o *maskable*), manifest e Open Graph saem de `theme.brand`.
- Os arquivos são gerados por `design/gerar-marca.py`, com nomes versionados.

---

## 4. Site3 (Rodada Prêmio): pronto para criar, ainda não criado

- **Logo do Mellow:** `design/logos/rodadapremio-mellow.png`. Arquivos gerados em `public/brand/rodadapremio/`.
- **Testado:** rodei o próprio site2 com `NEXT_PUBLIC_BRAND=rodadapremio`.
  - Funcionou: logo no header, no card e no rodapé; título, favicon, manifest e `og:site_name`.
  - O texto ficou "emoção **da** Rodada Prêmio".
  - SSE, cartelas e compra são idênticos.
- **Criar quando o gate for aprovado:**
  1. Copiar o site2 **sem** `.next`, `node_modules`, `.git` (o novo projeto ganha o seu), `design/originais`, logs, `.env*` e `ACESSO.local.md`.
  2. `npm ci`.
  3. Criar um `.env.local` próprio: `NEXT_PUBLIC_THEME=bingoshow`, `NEXT_PUBLIC_BRAND=rodadapremio`, e a **sala, o afiliado e o domínio da Rodada Prêmio** (também pendentes).
  4. Pesquisar resquícios de "Bingo Show" e rodar a mesma bateria de testes.

---

## 5. Evidência: bateria de testes do SSE (31/31)

Feita com um backend falso que segue o contrato de `docs/sse-backend.md` (eventos e payloads iguais), mais o navegador Chrome automatizado com um jogador logado.

- **Conexão:** 1 conexão aberta; URL com `token` e `roomId` do site.
- **Snapshot:** bola atual, 10 bolas, Top Winners, linha já ganha (sem reabrir modal), 4 cartelas + "Ver todas (6)".
- **`new_ball`:** atualiza; o mesmo número repetido não duplica.
- **Queda simples:** reconectou sozinho, sem bola duplicada e sem zerar cartelas.
- **Servidor recusando:** 4 tentativas em 9s (backoff, sem loop), mensagem clara na tela; voltou sozinho, sem conexão duplicada, e o aviso sumiu.
- **Ganhadores:** prêmio dividido em 1 modal; `draw_finish` repetido mostra o resumo uma vez, atualiza os próximos sorteios e mantém o login.
- **Estado zero:** sem cartelas, sem sorteio ("—"), sem modal; home com "Nenhum sorteio disponível" e "Em breve"; nenhum nome fictício.
- **`/livepos`:** PIN `265478` e sala do QR usados no SSE; 1 conexão; sem erros.

**Não testado:** um sorteio real do backend de produção (nenhum estava rodando, e falta a sala do BR).

---

## 6. Cache

| Camada | Situação |
|---|---|
| JS/CSS (`/_next/static`) | Hash no nome + `immutable`. Novo build = novos arquivos. OK. |
| Imagens, logos, manifest, `sw.js` | `max-age=0` (revalida sempre). Logo nova aparece no próximo acesso. OK. |
| Arquivos de marca | Nomes versionados (`-v1`). Trocar a logo = gerar `-v2`. |
| Service Worker | **Corrigido:** baixava o hero antigo (2 MB) e não limpava caches velhos. Agora tem versão e só guarda imagens como reserva offline. |
| HTML das páginas | `s-maxage` (o navegador ignora). ⚠️ **Na fase do Nginx:** não ativar `proxy_cache` para HTML, ou HTML velho vai apontar para chunks apagados. |
| Próximos sorteios | Só o cache de 30s do backend (Redis). |
| `/sites/by-domain` | O site2 não usa esta rota (a sala vem do `.env`). |

**Limpeza controlada para testes:**
1. Servidor: build em `~/site2-staging`, troca de pasta, `pm2 restart site2`. O build é sempre novo, porque a pasta staging é recriada.
2. Navegador: DevTools → Application → Service Workers → Unregister.
3. Ainda no navegador: Clear site data, depois Ctrl+Shift+R. Ou testar numa janela anônima.

---

## 7. Servidor: estado atual

| Processo PM2 | Pasta | Porta | Observação |
|---|---|---|---|
| bingo-backend / bingo-worker | `~/bingov1-backend` | 3010 / 3011 | **Não mexido.** 216 arquivos sem commit. |
| site2 | `~/site2` | 3030 | Atualizado hoje. Só ele reiniciou. |
| dispara-web, casino-* | outros projetos | 3009 / 3021 / 3022 | **Novos, de outro projeto. Não mexidos.** |

- **Portas ocupadas:** 3009, 3010, 3011, 3020, 3021, 3022, 3030, 6379 (Redis), 80, 443.
- **Portas livres sugeridas para os 3 sites:** 3040, 3041, 3042 (a confirmar na hora).
- **Nginx:** só o backend e `bac-bot.com`. **Nenhum site tem domínio configurado.**
- **`pm2 save`:** não executado. O dump atual é de 24/11 e inclui os processos de outros projetos.
- **Git:**
  - site2 local agora tem repositório (`34e39de` checkpoint inicial → `e8d43db`);
  - no servidor, site1 e site2 **não têm Git**;
  - backend e painel têm muito trabalho sem commit.

---

## 8. O que NÃO foi feito, e por quê

| Fase | Motivo |
|---|---|
| Criar o site3 | O gate do site2 depende dos bloqueios 1 a 3 (regra do prompt) |
| Renomear site1/site2 (fase 8) | Só depois de validar os três sites |
| Nginx, HTTPS, domínios (fase 9) | Domínios desconhecidos, sem acesso `sudo`; o prompt manda fazer só depois da validação |
| Limpeza (fase 10) | É a última fase. **Nada foi apagado.** |

**Candidatos à limpeza (só listados, para revisar depois):**

| Caminho no servidor | Tamanho | Observação |
|---|---|---|
| `~/site2-anterior` | ~724 MB | Rollback da versão de 25/11 03:57, com `node_modules` |
| `~/site2-backup-20261125-0357.tgz` | 4,6 MB | Backup da versão anterior a 25/11 |
| `~/bingo-tv` | 1,2 GB | "Cópia antiga da TV" (CONTEXTO.md) |
| `~/teste` | 1,1 GB | Protótipos |
| `~/bingo-tv-marcola-backup-*` | ~4,2 MB | Backups da TV |
| `~/bingo-tv-backup-loteriai-20261106-1045` | 428 KB | Backup da TV |
| `~/backup-fontes` | 1,8 MB | Backup manual |

---

## 9. Próximos passos, em ordem

1. Trazer os dados dos bloqueios 1 a 4 (painel / Ribas / Mellow).
2. Configurar e publicar o site2 com a sala real. Testar com uma conta real: login, cadastro, compra e `/live` durante um sorteio.
3. Aprovar o gate e criar o checkpoint final.
4. Criar o site3 (seção 4).
5. Escolher portas e domínios. Configurar o Nginx: um domínio por site, HTTPS, SSE sem buffering e sem cache. Depois, `pm2 save`.
6. Renomear um processo por vez, testando cada um.
7. Limpar a partir da lista da seção 8.
