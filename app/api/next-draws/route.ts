import { NextResponse, type NextRequest } from "next/server";
import { siteRoomFor } from "@/lib/site-room";
import { mockDraws } from "@/lib/mock";
import { t } from "@/lib/i18n";

// A sala depende do domínio da requisição, então a rota é dinâmica.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const base = process.env.NEXT_PUBLIC_API_URL;
  const mocksEnabled = process.env.NEXT_PUBLIC_ENABLE_MOCKS === "true";
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const roomId = siteRoomFor(host).roomId;
  // Sem sala configurada para este domínio: não cai em sala de outro site nem em mock.
  if (!roomId && !mocksEnabled) {
    return NextResponse.json({ message: t("Sala deste site ainda não configurada.") }, { status: 503 });
  }
  if (!base) {
    return mocksEnabled
      ? NextResponse.json(mockDraws())
      : NextResponse.json({ message: "NEXT_PUBLIC_API_URL não configurada." }, { status: 503 });
  }
  try {
    const response = await fetch(`${base}/bingo/tvapp/next-draws`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roomId }),
      // sem cache aqui: o backend já guarda 30s no Redis (bingo:next_draws:room:<id>);
      // um segundo cache no site dobrava o atraso depois de um draw_finish.
      cache: "no-store"
    });
    if (!response.ok) throw new Error("upstream");
    const draws = await response.json();
    return NextResponse.json(draws.filter((draw: { scheduledAt: string }) => new Date(draw.scheduledAt).getTime() > Date.now()));
  } catch {
    return mocksEnabled
      ? NextResponse.json(mockDraws())
      : NextResponse.json({ message: t("Não foi possível consultar os próximos sorteios.") }, { status: 502 });
  }
}
