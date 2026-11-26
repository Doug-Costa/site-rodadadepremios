import { NextResponse } from "next/server";
import { t } from "@/lib/i18n";

export async function POST(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    return NextResponse.json({ message: "NEXT_PUBLIC_API_URL não configurada." }, { status: 503 });
  }
  try {
    const body = await request.json();
    const response = await fetch(`${base}/bingo/draws/check-draw-ticket`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || t("Erro ao consultar bilhete do sorteio.") }, { status: 500 });
  }
}
