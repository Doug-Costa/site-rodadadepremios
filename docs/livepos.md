# Rota Live POS (`/livepos`) - Visualização de Sorteio via QR Code POS

A rota `/livepos` foi desenvolvida especificamente para clientes que adquiriram bilhetes de Bingo em pontos de venda físicos (terminais POS). Ao realizar a leitura do QR Code impresso no comprovante ou bilhete POS, o cliente é direcionado para esta página e consegue acompanhar a transmissão do sorteio ao vivo em tempo real sem a necessidade de realizar cadastro ou login no site.

---

## 1. Parâmetros de URL (Payload do QR Code)

A URL lida pelo QR Code envia os seguintes parâmetros via Query String para o domínio do site:

| Parâmetro | Parâmetro Alternativo | Tipo | Descrição |
| :--- | :--- | :--- | :--- |
| `drawId` | `drawid` | `string` | ID único (UUID) do sorteio a ser consultado. |
| `ticketId` | `ticketid` | `string` / `number` | ID do bilhete (UUID ou ID incremental impresso no cupom). |
| `roomId` | `roomid` | `string` | ID da sala de Bingo associada ao sorteio. |
| `pin` | `pin` | `string` | Código PIN do terminal POS / sala para autenticação no stream SSE. |
| `afiliadoid` | `affiliateId` / `affiliate` | `string` | UUID do afiliado indicador. Armazenado em `localStorage` para vinculação automática no cadastro. |

### Exemplo de URL Gerada pelo QR Code:
```http
https://site.com/livepos?drawId=c0a80101-8b9a-4c2d-9e12-3456789abcde&ticketId=1046&roomId=80b13973-e1b3-4149-9d89-4eb18e91d053&pin=265478&afiliadoid=3fc90235-3ebd-49b7-9fb5-c24b059ebf49
```

> [!NOTE]
> **Retenção de Afiliado para Registro:**
> Quando o parâmetro `afiliadoid` (ou `affiliateId`/`affiliate`) está presente na URL da leitura do QR Code, o sistema salva automaticamente este UUID na chave `bingo_affiliate_id` do `localStorage`. Se o usuário anônimo clicar no link/botão **Cadastre-se**, o modal de registro reutilizará esse `affiliateId` na chamada `POST /auth/player/register` (`affiliateId: "..."` e `?affiliate=...`), garantindo o comissionamento e vinculo com o afiliado responsável pelo ponto de venda POS.

---

## 2. Endpoints e Integrações de Backend

### 2.1. Conferência do Bilhete: `POST /bingo/draws/check-draw-ticket`

Assim que o usuário acessa a rota `/livepos`, a aplicação realiza uma requisição para o endpoint público de checagem do bilhete (com suporte ao proxy Next.js `POST /api/check-draw-ticket`).

* **Descrição:** Endpoint público (`@Public()`) para conferência e verificação de status e horário do sorteio.
* **Request Body:**
```json
{
  "drawId": "c0a80101-8b9a-4c2d-9e12-3456789abcde",
  "ticketId": "1046"
}
```

* **Response Payload (`200 OK`):**
```json
{
  "exists": true,
  "drawExists": true,
  "ticketExists": true,
  "statusMessage": "O sorteio será realizado em 15 minutos e 30 segundos.",
  "isFinished": false,
  "timeRemainingFormatted": "15 minutos e 30 segundos",
  "draw": {
    "id": "c0a80101-8b9a-4c2d-9e12-3456789abcde",
    "scheduledAt": "2026-08-06T20:00:00.000Z",
    "status": "SCHEDULED",
    "finishedAt": null
  },
  "ticket": {
    "id": "eabde151-66da-4924-92eb-fcc913e8cf88",
    "incrementalId": 1046,
    "drawId": "c0a80101-8b9a-4c2d-9e12-3456789abcde",
    "playerId": "b66e3905-3a9c-4085-8715-9331f0adb4c5",
    "totalValue": 2.50,
    "status": "PENDING",
    "statuswin": false,
    "numbers": [
      {
        "value": 0.50,
        "status": "pending",
        "numbers": [
          [7, 16, 74, 82, 89],
          [10, 17, 31, 65, 72],
          [33, 38, 55, 70, 76]
        ]
      }
    ],
    "createdAt": "2026-08-06T18:00:00.000Z"
  }
}
```

---

### 2.2. Transmissão em Tempo Real via SSE: `GET /bingo/realtime-sse/stream`

Simultaneamente à chamada REST de verificação do bilhete, o aplicativo frontend inicia imediatamente a conexão com o endpoint de Server-Sent Events (SSE) do backend utilizando os parâmetros `pin` e `roomId` extraídos da URL:

```http
GET /bingo/realtime-sse/stream?pin=265478&roomId=80b13973-e1b3-4149-9d89-4eb18e91d053
```

Isso garante que, mesmo enquanto a verificação do bilhete está carregando, a transmissão do sorteio ao vivo já é renderizada ao fundo.

---

## 3. Interface de Usuário e Modal POS

A página `/livepos` mantém a mesma estrutura visual e motor de sorteio em tempo real da página `/live`, com a adição de um modal informativo sobreposto.

### 3.1. Características do Modal POS:
1. **Fundo Semitransparente com Desfocagem:**
   O overlay do modal possui transparência e efeito glassmorphism (`backdrop-filter: blur(5px)`), permitindo que o cliente visualize a transmissão do sorteio acontecendo ao fundo.

2. **Estados e Mensagens Dinâmicas:**
   * **Sorteio Futuro / Agendado (`!isFinished && exists && drawExists && ticketExists`):**
     * *Título:* `"Bem-vindo! O sorteio será iniciado em X tempo"`
     * *Subtítulo:* `"Você pode também se registrar no site para jogar online!"` (fonte menor)
   * **Sorteio Concluído (`isFinished === true`):**
     * *Título:* `"Bem-vindo! O sorteio já foi realizado"`
     * *Subtítulo:* `"Você pode também se registrar no site para jogar online!"`
   * **Sorteio ou Bilhete Inexistente (`exists === false` ou erro):**
     * *Título:* `"Bem-vindo! Este sorteio não existe"`
     * *Subtítulo:* `"Você pode também se registrar no site para jogar online!"`

3. **Exibição de Cartelas (Palpites POS):**
   * Posicionado abaixo do botão **Acessar**.
   * Renderizado em **2 colunas de cartelas**, com cada cartela contendo 3 linhas por 5 colunas (matriz 5x3 de 15 números).
   * Os números das cartelas são marcados em tempo real conforme as bolas são sorteadas (`new_ball` / `snapshot`).

4. **Botão Acessar:**
   * Ao clicar no botão **Acessar**, o modal é fechado, concedendo visão total da tela do sorteio ao vivo com as cartelas carregadas no painel `"☘ MINHAS CARTELAS ☘"`.

---

## 4. Estrutura de Arquivos Criados / Modificados

* `app/livepos/page.tsx`: Componente de página React (Next.js App Router) com suporte a `Suspense`, `useSearchParams`, conexão SSE e integração REST.
* `app/api/check-draw-ticket/route.ts`: Proxy API Route Next.js para encaminhar requisições POST para o backend.
* `lib/api.ts`: Exportação do tipo `CheckDrawTicketResponse` e da função `checkDrawTicket(drawId, ticketId)`.
* `app/globals.css`: Classes de estilização `.pos-modal-overlay`, `.pos-modal-content`, `.pos-modal-cards-grid` e adaptações responsivas mobile.
* `docs/livepos.md`: Documentação técnica completa da rota `/livepos`.
