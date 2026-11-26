// Rótulos de sorteio a partir dos dados reais do backend (POST /bingo/tvapp/next-draws).
// O backend manda `incrementalId` (número do sorteio) e não manda nome de sala;
// nada aqui inventa nome, número ou valor.
import type { Draw } from "./types";
import { tf, t } from "./i18n";

/** Número do sorteio ("154") ou "" se o backend não mandou. */
export function drawNumber(draw: Draw): string {
  const n = Number(draw.incrementalId);
  return Number.isFinite(n) && n > 0 ? String(n) : "";
}

/** Classe para encolher o número na bola quando ele tem 4+ dígitos (ex.: #5587). */
export function ballDigitsClass(num: string): string {
  return num.length >= 5 ? "digits-5" : num.length === 4 ? "digits-4" : "";
}

/** Nome da sala, senão "Sorteio #154", senão "Próximo sorteio". */
export function drawTitle(draw: Draw): string {
  if (draw.room?.name) return draw.room.name;
  const n = drawNumber(draw);
  return n ? tf("Sorteio #{id}", { id: n }) : t("Próximo sorteio");
}

/** Date válida ou null (evita "Invalid Date" na tela). */
export function drawDate(draw: Draw): Date | null {
  const d = new Date(draw.scheduledAt);
  return Number.isNaN(d.getTime()) ? null : d;
}
