Entendendo o problema
Você tem um backend NestJS que fornece a lista de sorteios com seus horários. No frontend Next.js, cada cliente faz uma requisição para obter o próximo sorteio disponível. Com 500 clientes simultâneos, são 500 requisições batendo no mesmo endpoint, o que pode sobrecarregar seu backend (e o Supabase).

A ideia de usar o backend interno do Next.js (API Routes ou Server Actions) como um cache intermediário é excelente. Assim, você reduz drasticamente a quantidade de chamadas ao seu servidor principal, pois o Next.js pode armazenar em cache a resposta e revalidá-la em intervalos regulares.

O Next.js oferece várias formas de cachear dados no lado do servidor. Vou te mostrar duas abordagens práticas:

Cache em memória dentro de uma API Route (com timer para atualização).

Cache nativo do Next.js com fetch e revalidate (mais simples, usando ISR ou Data Cache).

Solução 1: API Route com cache em memória + atualização periódica
Crie uma API Route no Next.js (ex: app/api/next-draw/route.ts ou pages/api/next-draw.ts) que:

Mantém um cache em memória (objeto global) com os dados e um timestamp de expiração.

Um setInterval (ou setTimeout recursivo) dispara a atualização do cache a cada X segundos (ex: 30s).

Quando os clientes acessam a rota, ela retorna os dados do cache instantaneamente, sem tocar no backend NestJS.

Exemplo com App Router (app/api/next-draw/route.ts):

typescript
// app/api/next-draw/route.ts
import { NextResponse } from 'next/server';

// Cache em memória (global para o Node.js)
let cachedData: any = null;
let lastFetchTime = 0;
const CACHE_TTL = 30_000; // 30 segundos (ajuste conforme necessário)

// Função que busca os dados do backend NestJS
async function fetchDrawsFromBackend() {
  const res = await fetch('https://seu-backend.com/draws/next', {
    headers: { 'Content-Type': 'application/json' },
    // Se quiser, inclua credenciais/token
  });
  if (!res.ok) throw new Error('Erro ao buscar sorteios');
  return res.json();
}

// Função que atualiza o cache
async function refreshCache() {
  try {
    console.log('🔄 Atualizando cache de sorteios...');
    const data = await fetchDrawsFromBackend();
    cachedData = data;
    lastFetchTime = Date.now();
    console.log('✅ Cache atualizado');
  } catch (error) {
    console.error('❌ Erro ao atualizar cache:', error);
    // Mantém o cache antigo em caso de falha
  }
}

// Inicializa o cache na primeira execução (se ainda não tiver)
if (!cachedData) {
  refreshCache();
}

// Agenda a atualização periódica (apenas uma vez)
if (!global.__refreshInterval) {
  global.__refreshInterval = setInterval(refreshCache, CACHE_TTL);
  // Limpeza opcional quando o servidor desliga (em desenvolvimento)
  if (process.env.NODE_ENV !== 'production') {
    // Em produção, o Next.js gerencia o ciclo de vida, mas é seguro.
  }
}

// Handler da rota GET
export async function GET() {
  // Se o cache estiver vazio (ex: primeiro acesso), busca síncrono
  if (!cachedData) {
    await refreshCache();
  }

  // Retorna os dados cacheados
  return NextResponse.json(cachedData, {
    headers: {
      'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
Observações importantes:

O setInterval funciona bem em um ambiente Node.js contínuo (como um servidor dedicado ou container). Em serverless (Vercel, Netlify), o cache em memória não persiste entre invocações e o setInterval pode não ser executado como esperado. Nesse caso, prefira a Solução 2 (cache nativo) ou use um serviço externo como Redis.

Use global para evitar múltiplos intervals em hot-reload (desenvolvimento).

Adicione um cabeçalho Cache-Control para que proxies e CDNs também possam cachear (opcional).

Solução 2: Cache nativo do Next.js com fetch + revalidate
No App Router, você pode usar o Data Cache do Next.js com a opção next: { revalidate } dentro de um Server Component ou de uma API Route. Isso é mais simples e funciona bem em serverless, pois o cache é armazenado pelo próprio Next.js (em um sistema de persistência).

Crie uma API Route que faz o fetch com revalidação:

typescript
// app/api/next-draw/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  // O Next.js automaticamente cacheia esta requisição por 30 segundos
  const res = await fetch('https://seu-backend.com/draws/next', {
    next: { revalidate: 30 }, // revalida a cada 30 segundos
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    return NextResponse.json({ error: 'Falha ao buscar' }, { status: 500 });
  }

  const data = await res.json();

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
    },
  });
}
Como funciona:

A primeira requisição chama o backend e guarda a resposta.

Nas próximas 30 segundos, o Next.js serve a resposta do cache (sem chamar o backend).

Após 30 segundos, a próxima requisição dispara uma revalidação em background, mas ainda serve o dado antigo até que a nova resposta esteja pronta (stale-while-revalidate). Isso garante baixa latência.

Vantagem: Não precisa gerenciar timer manualmente; o Next.js cuida disso. Funciona em qualquer ambiente (serverless inclusive).

Como os clientes acessam?
No frontend Next.js (componentes client ou server), você faz uma requisição para a sua própria API Route:

tsx
// Exemplo em um componente client
const response = await fetch('/api/next-draw');
const draws = await response.json();
Ou, se estiver usando Server Components, pode chamar diretamente a rota ou usar fetch com a URL absoluta.

Considerações adicionais
1. Filtragem de sorteios vencidos
Sua lógica de "sorteio acabou" pode ser aplicada tanto no backend NestJS quanto no frontend.
Recomendação: Deixe o backend retornar apenas os sorteios válidos (futuros ou em andamento). Assim o cache já guarda dados prontos para exibir. Se precisar de uma contagem regressiva, você pode calcular no frontend usando o horário atual.

2. Escalabilidade
Com cache de 30 segundos, você reduz de 500 requisições a cada 30s para apenas 1 requisição ao backend (a cada 30s). Ou seja, uma redução de 99,8%.

Se usar a Solução 2 (cache nativo), o Next.js gerencia o cache de forma distribuída (se você usar plataformas como Vercel, o cache é compartilhado entre as regiões).

3. Atualização em tempo real
Se você precisar que os clientes vejam mudanças instantaneamente (ex: quando um sorteio é finalizado), o polling de 30s pode não ser suficiente. Nesse caso, combine com WebSockets ou Server-Sent Events (SSE) para notificar os clientes. Mas, pelo seu cenário, o cache periódico já resolve o gargalo.

4. Usando Redis (para maior robustez)
Se você estiver em um ambiente com múltiplas instâncias do Next.js (ex: Kubernetes), o cache em memória não será compartilhado. Use Redis como cache externo:

typescript
// Exemplo com Redis (ioredis)
import Redis from 'ioredis';
const redis = new Redis(process.env.REDIS_URL);

export async function GET() {
  const cached = await redis.get('next-draw');
  if (cached) {
    return NextResponse.json(JSON.parse(cached));
  }

  const data = await fetchFromBackend();
  await redis.set('next-draw', JSON.stringify(data), 'EX', 30);
  return NextResponse.json(data);
}
Conclusão
A abordagem mais simples e eficaz para seu caso é:

Criar uma API Route no Next.js que consome seu backend NestJS.

Usar o cache nativo do Next.js com next: { revalidate: 30 } (Solução 2) – isso requer pouco código e funciona perfeitamente em produção.

Fazer os clientes chamarem essa API Route (e não o backend diretamente).

Isso resolve o problema de milhares de requisições, mantendo os dados atualizados a cada 30 segundos (ou o intervalo que você definir).

Se precisar de um controle mais fino ou estiver em um ambiente com muitas instâncias, opte pela Solução 1 com Redis.

Teste com uma carga simulada (ex: usando k6) para ver a redução de requisições no backend – você verá que a melhoria é drástica. 🚀