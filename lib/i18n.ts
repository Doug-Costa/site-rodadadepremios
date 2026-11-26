// Textos e moeda por tema.
//
// O português continua escrito direto no código (é a chave). `t("Texto")`
// devolve a tradução do idioma do tema ativo — ou o próprio texto, se o tema
// for português ou a tradução não existir. Assim o tema "default" segue
// exatamente igual e cada tela continua legível no código-fonte.
//
//   t("Próximos sorteios")                 -> "Próximos sorteos"
//   tf("Página {page} de {total}", {...})  -> interpolação
//   money(1500000)                          -> "₲ 1.500.000" | "R$ 1.500.000,00"
//
// Para adicionar um idioma: crie um dicionário como ES e ligue em DICTS.

import { theme } from "./theme";

const ES: Record<string, string> = {
  // ── navegação / header / menu mobile
  "Início": "Inicio",
  "Sorteios": "Sorteos",
  "Meus tickets": "Mis billetes",
  "Ao vivo": "En vivo",
  "Promoções": "Promociones",
  "Suporte": "Soporte",
  "Carteira": "Billetera",
  "Perfil": "Perfil",
  "Abrir menu": "Abrir menú",
  "Olá,": "Hola,",
  "Jogador": "Jugador",
  "Sair": "Salir",
  "Entrar": "Iniciar sesión",
  "Cadastre-se": "Registrarme",
  "início": "inicio",

  // ── home
  "TODO DIA É DIA DE SORTE": "TODOS LOS DÍAS SON DE SUERTE",
  "A sua sorte": "Tu suerte",
  "pode mudar": "puede cambiar",
  "hoje!": "¡hoy!",
  "Diversão que": "Diversión que",
  "premia de verdade.": "premia de verdad.",
  "Comprar tickets": "Comprar billetes",
  "Jackpot acumulado": "Pozo acumulado",
  "100% seguro": "100% seguro",
  "Seus dados sempre protegidos": "Tus datos siempre protegidos",
  "Pagamentos rápidos": "Pagos rápidos",
  "Prêmios pagos via PIX": "Premios pagados al instante",
  "Super promoções": "Súper promociones",
  "Mais chances de ganhar": "Más chances de ganar",
  "Últimos ganhadores": "Ganadores recientes",
  "Ver todos": "Ver todos",
  "jogadores online": "jugadores en línea",
  "todos os dias": "todos los días",
  "Prêmios": "Premios",
  "milionários": "millonarios",
  "SUA CHANCE COMEÇA AQUI": "TU CHANCE EMPIEZA AQUÍ",
  "Compre seus": "Comprá tus",
  "tickets": "billetes",
  "Escolha seus números": "Elegí tus números",
  "e boa sorte!": "¡y buena suerte!",
  "Comprar agora": "Comprar ahora",
  "Muito mais que um jogo,": "Mucho más que un juego,",
  "uma experiência!": "¡una experiencia!",
  "Jogue agora!": "¡Jugá ahora!",

  // ── lista de sorteios / compra
  "Próximos sorteios": "Próximos sorteos",
  "Próximos": "Próximos",
  "sorteios": "sorteos",
  "Buscando sorteios...": "Buscando sorteos...",
  "Buscando sorteios reais...": "Buscando sorteos...",
  "API indisponível": "Servicio no disponible",
  "Falha ao carregar sorteios.": "Error al cargar los sorteos.",
  "Nenhum sorteio disponível": "Ningún sorteo disponible",
  "Novas rodadas aparecerão aqui.": "Las nuevas rondas aparecerán aquí.",
  "Sorteio #{id}": "Sorteo #{id}",
  "Ver sorteio": "Ver sorteo",
  "+ Jackpot": "+ Pozo",
  "Jackpot:": "Pozo:",
  "Comprar ticket": "Comprar billete",
  "PRÓXIMO EM": "PRÓXIMO EN",
  "COMPRE SEM SAIR DO AO VIVO": "COMPRÁ SIN SALIR DEL EN VIVO",
  "Comprando...": "Comprando...",
  "Comprar": "Comprar",
  "Falha na compra.": "Error en la compra.",
  "{n} cartelas compradas para {time}.": "{n} cartones comprados para las {time}.",
  "AGENDA DA SORTE": "AGENDA DE LA SUERTE",
  "Escolha a melhor rodada e garanta suas cartelas.": "Elegí la mejor ronda y asegurá tus cartones.",
  "Pesquisar por data": "Buscar por fecha",
  "Limpar filtro": "Limpiar filtro",
  "Inscrições abertas": "Inscripciones abiertas",
  "Sala Ouro": "Sala Oro",
  "1º prêmio": "1.er premio",
  "2º prêmio": "2.º premio",
  "3º prêmio": "3.er premio",
  "Total de prêmios": "Total en premios",
  "Quantidade de tickets": "Cantidad de billetes",
  "Diminuir quantidade": "Disminuir cantidad",
  "Aumentar quantidade": "Aumentar cantidad",
  "Nenhum sorteio futuro encontrado nesta data.": "No se encontraron sorteos para esta fecha.",
  "COMPRA CONFIRMADA": "COMPRA CONFIRMADA",
  "Suas cartelas": "Tus cartones",
  "Boa sorte! Acompanhe seus números ao vivo.": "¡Buena suerte! Seguí tus números en vivo.",
  "Fechar": "Cerrar",
  "Ir para o ao vivo": "Ir al en vivo",
  "{n} ticket(s) comprado(s) com sucesso!": "¡{n} billete(s) comprado(s) con éxito!",

  // ── login / cadastro
  "BEM-VINDO DE VOLTA": "BIENVENIDO DE NUEVO",
  "VENHA SER UM CAMPEÃO": "VENÍ A SER UN CAMPEÓN",
  "Entre para jogar": "Ingresá para jugar",
  "Crie sua conta": "Creá tu cuenta",
  "A sorte está esperando por você.": "La suerte te está esperando.",
  "É rápido, seguro e você já pode jogar.": "Es rápido, seguro y ya podés jugar.",
  "Nome completo": "Nombre completo",
  "Telefone": "Teléfono",
  "CPF": "Cédula de identidad",
  "Seu e-mail": "Tu correo electrónico",
  "Sua senha": "Tu contraseña",
  "Aguarde...": "Esperá...",
  "ENTRAR": "INGRESAR",
  "CRIAR MINHA CONTA": "CREAR MI CUENTA",
  "Ainda não tem conta? Cadastre-se": "¿Todavía no tenés cuenta? Registrate",
  "Já tem uma conta? Entrar": "¿Ya tenés cuenta? Ingresá",
  "Tente novamente.": "Intentá de nuevo.",

  // ── tickets
  "Não foi possível carregar os tickets.": "No se pudieron cargar los billetes.",
  "SUA ÁREA": "TU ÁREA",
  "Meus": "Mis",
  "Entre para ver seus tickets": "Ingresá para ver tus billetes",
  "Acompanhe suas cartelas, sorteios e premiações.": "Seguí tus cartones, sorteos y premios.",
  "Entrar agora": "Ingresar ahora",
  "De": "Desde",
  "Até": "Hasta",
  "Pesquisar": "Buscar",
  "Ticket": "Billete",
  "Sala": "Sala",
  "Sorteio": "Sorteo",
  "Valor": "Monto",
  "Nenhum ticket encontrado": "No se encontraron billetes",
  "Quando você comprar, suas cartelas aparecerão aqui.": "Cuando compres, tus cartones aparecerán aquí.",
  "Página {page} de {total}": "Página {page} de {total}",

  // ── carteira (demonstrativa)
  "Informe um valor válido.": "Ingresá un monto válido.",
  "Depósito demonstrativo registrado. Nenhum dinheiro foi movimentado.": "Depósito de demostración registrado. No se movió dinero.",
  "Retirada demonstrativo registrado. Nenhum dinheiro foi movimentado.":"Retiro de demostración registrado. No se movió dinero.",
  "MINHA CONTA": "MI CUENTA",
  "Minha": "Mi",
  "carteira": "billetera",
  "Entre para acessar a carteira": "Ingresá para acceder a la billetera",
  "AMBIENTE DEMONSTRATIVO — depósitos e retiradas abaixo não movimentam dinheiro real.": "ENTORNO DE DEMOSTRACIÓN — los depósitos y retiros de abajo no mueven dinero real.",
  "Saldo disponível": "Saldo disponible",
  "Conta de": "Cuenta de",
  "Depositar": "Depositar",
  "Retirar": "Retirar",
  "Valor demonstrativo": "Monto de demostración",
  "Simular depósito": "Simular depósito",
  "Simular retirada": "Simular retiro",
  "Histórico demonstrativo": "Historial de demostración",
  "Depósito": "Depósito",
  "Retirada": "Retiro",
  "Nenhuma movimentação demonstrativa.": "Ningún movimiento de demostración.",
  "DEMONSTRAÇÃO": "DEMOSTRACIÓN",

  // ── perfil
  "As novas senhas não coincidem.": "Las nuevas contraseñas no coinciden.",
  "Senha alterada com sucesso.": "Contraseña cambiada con éxito.",
  "Não foi possível alterar a senha.": "No se pudo cambiar la contraseña.",
  "Meu": "Mi",
  "perfil": "perfil",
  "Entre para acessar seu perfil": "Ingresá para acceder a tu perfil",
  "E-mail da conta": "Correo de la cuenta",
  "Conta verificada": "Cuenta verificada",
  "Saldo": "Saldo",
  "Abrir carteira": "Abrir billetera",
  "Sair da conta": "Cerrar sesión",
  "Alterar senha": "Cambiar contraseña",
  "Use uma senha forte e diferente das demais.": "Usá una contraseña fuerte y diferente de las demás.",
  "Senha atual": "Contraseña actual",
  "Nova senha": "Nueva contraseña",
  "Confirmar nova senha": "Confirmar nueva contraseña",
  "Atualizar senha": "Actualizar contraseña",

  // ── ao vivo / livepos
  "Bingo": "Bingo",
  "ao vivo": "en vivo",
  "VOCÊ GANHOU!": "¡GANASTE!",
  "BINGO!": "¡BINGO!",
  "{n}ª LINHA!": "¡{n}ª LÍNEA!",
  "{n}ª LINHA": "{n}ª LÍNEA",
  "1ª LINHA": "1ª LÍNEA",
  "2ª LINHA": "2ª LÍNEA",
  "BINGO": "BINGO",
  "PRÊMIO DIVIDIDO!": "¡PREMIO DIVIDIDO!",
  "PARABÉNS! {names}": "¡FELICITACIONES! {names}",
  "TEMOS UM GANHADOR": "TENEMOS UN GANADOR",
  "VOCÊ GANHOU O JACKPOT!": "¡GANASTE EL POZO!",
  "JACKPOT!": "¡POZO ACUMULADO!",
  "JACKPOT DIVIDIDO!": "¡POZO DIVIDIDO!",
  "PARABÉNS, O ACUMULADO É SEU!": "¡FELICITACIONES, EL POZO ES TUYO!",
  "O ACUMULADO SAIU!": "¡SALIÓ EL POZO!",
  "Endereço SSE não configurado.": "Dirección de transmisión no configurada.",
  "Autenticação inválida. Saia e entre novamente.": "Autenticación inválida. Salí e ingresá de nuevo.",
  "Conexão rejeitada ou interrompida.": "Conexión rechazada o interrumpida.",
  "Não foi possível entrar:": "No se pudo ingresar:",
  "Conectando sua sessão...": "Conectando tu sesión...",
  "Entre para conectar suas cartelas e acompanhar o sorteio.": "Ingresá para conectar tus cartones y seguir el sorteo.",
  "Falha na conexão:": "Error de conexión:",
  "Conectando ao sorteio...": "Conectando al sorteo...",
  "Conectando ao sorteio ao vivo...": "Conectando al sorteo en vivo...",
  "ACUMULADO": "POZO ACUMULADO",
  "PRÊMIO 1": "LÍNEA",
  "PRÊMIO 2": "LÍNEA 2",
  "PRÊMIO 3": "LÍNEA 3",
  "BOLAS": "BOLAS",
  "TOTAL": "TOTAL",
  "★ NÚMERO SORTEADO ★": "★ NÚMERO SORTEADO ★",
  "ÚLTIMAS": "ÚLTIMAS",
  "bolas sorteadas de 90": "bolas sorteadas de 90",
  "CUPOM": "CUPÓN",
  "JOGADOR": "JUGADOR",
  "PEDRAS QUE FALTAM": "NÚMEROS QUE FALTAN",
  "Aguardando jogadores próximos de ganhar...": "Esperando jugadores cerca de ganar...",
  "☘ NÚMEROS SORTEADOS ☘": "☘ NÚMEROS SORTEADOS ☘",
  "☘ MINHAS CARTELAS ☘": "☘ MIS CARTONES ☘",
  "Conectado ao vivo": "Conectado en vivo",
  "Conectado ao vivo (POS)": "Conectado en vivo (POS)",
  "SSE desconectado": "Transmisión desconectada",
  "Aguardando autenticação": "Esperando autenticación",
  "Aguardando transmissão...": "Esperando transmisión...",
  "CARTELA": "CARTÓN",
  "Ainda não tem cartela?": "¿Todavía no tenés tu cartón?",
  "Sua sorte pode estar no próximo sorteio!": "¡Tu suerte puede estar en el próximo sorteo!",
  "Pode ser seu no próximo sorteio!": "¡Puede ser tuyo en el próximo sorteo!",
  "DIVIDIDO!": "¡DIVIDIDO!",
  "DIVIDIDO": "DIVIDIDO",
  "+ JACKPOT": "+ POZO",
  "Ganhador": "Ganador",
  "Ganhador {n}": "Ganador {n}",
  "Este aviso fechará automaticamente.": "Este aviso se cerrará automáticamente.",
  "SORTEIO ENCERRADO": "SORTEO FINALIZADO",
  "Resumo de ganhadores": "Resumen de ganadores",
  "Sem ganhador informado": "Sin ganador informado",
  "JACKPOT": "POZO",
  "Jackpot pago": "Pozo pagado",
  "Este resumo fechará em 15 segundos. Você continuará na transmissão.": "Este resumen se cerrará en 15 segundos. Seguirás en la transmisión.",
  "Não foi possível verificar os dados do bilhete.": "No se pudieron verificar los datos del billete.",
  "Verificando bilhete...": "Verificando billete...",
  "Aguarde enquanto consultamos o status do seu bilhete POS.": "Esperá mientras consultamos el estado de tu billete POS.",
  "Acessar": "Acceder",
  "Cartelas do Bilhete": "Cartones del billete",
  "Você pode também se registrar no site para jogar online!": "¡También podés registrarte en el sitio para jugar en línea!",
  "Cadastre-se aqui": "Registrate aquí",
  "Bem-vindo! Este sorteio não existe": "¡Bienvenido! Este sorteo no existe",
  "Bem-vindo! O sorteio já foi realizado": "¡Bienvenido! El sorteo ya se realizó",
  "Bem-vindo! O sorteio será iniciado em": "¡Bienvenido! El sorteo comenzará en",
  "breve": "breve",
  "Carregando página POS...": "Cargando página POS...",
  "Carregando...": "Cargando...",

  // ── chat de suporte
  "Conectado": "Conectado",
  "Reconectando...": "Reconectando...",
  "Manda sua dúvida — nossa equipe (ou a IA) responde por aqui. 😊": "Mandá tu consulta — nuestro equipo (o la IA) responde por aquí. 😊",
  "Assistente": "Asistente",
  "Atendente": "Agente",
  "Digite sua mensagem...": "Escribí tu mensaje...",
  "Enviar": "Enviar",

  // ── PWA / rodapé
  "Instale o {app}": "Instalá {app}",
  "Acesse como aplicativo.": "Accedé como aplicación.",
  "Instalar": "Instalar",
  "Agora não": "Ahora no",
  "Jogue com responsabilidade. Proibido para menores de 18 anos.": "Jugá con responsabilidad. Prohibido para menores de 18 años.",
  "Todos os direitos reservados.": "Todos los derechos reservados.",

  // ── mensagens da API (lib/api.ts, proxies)
  "Sua sessão expirou. Entre novamente para continuar.": "Tu sesión expiró. Ingresá de nuevo para continuar.",
  "Não foi possível completar a operação.": "No se pudo completar la operación.",
  "Refresh token indisponível.": "Sesión no disponible.",
  "Não foi possível renovar a sessão.": "No se pudo renovar la sesión.",
  "Link de acesso inválido ou expirado. Solicite um novo link ao operador.": "Enlace de acceso inválido o vencido. Solicitá un nuevo enlace al operador.",
  "Não foi possível consultar os próximos sorteios.": "No se pudieron consultar los próximos sorteos.",
  "Erro ao consultar bilhete do sorteio.": "Error al consultar el billete del sorteo.",
};

const DICTS: Record<string, Record<string, string> | null> = { pt: null, es: ES };
const dict = DICTS[theme.language] ?? null;

/** Traduz um texto em português para o idioma do tema ativo. */
export function t(text: string): string {
  if (!dict) return text;
  const hit = dict[text];
  if (hit === undefined && process.env.NODE_ENV !== "production") console.warn(`[i18n] sem tradução (${theme.language}):`, text);
  return hit ?? text;
}

/** t() com interpolação de {chaves}. */
export function tf(text: string, vars: Record<string, string | number>): string {
  return t(text).replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match));
}

/** Locale para datas/horas do tema ativo. */
export const LOCALE = theme.locale;

/** true quando o tema exibe guaranis. */
export const IS_PYG = theme.currency === "PYG";

/** Símbolo da moeda do tema. */
export const CURRENCY_SYMBOL = IS_PYG ? "₲" : "R$";

function groupThousands(value: number) {
  // Separador "." manual: o Intl em espanhol não agrupa números de 4 dígitos ("1000").
  const sign = value < 0 ? "-" : "";
  return sign + String(Math.abs(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/**
 * Formata valores na moeda do tema.
 * BRL: idêntico ao formato original do site ("R$ 1.234,50").
 * PYG: guarani sem centavos ("₲ 1.234").
 */
export function money(value: unknown): string {
  const parsed = Number(value);
  const safe = Number.isFinite(parsed) ? parsed : 0;
  if (IS_PYG) return `₲ ${groupThousands(Math.round(safe))}`;
  return `R$ ${safe.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
}
