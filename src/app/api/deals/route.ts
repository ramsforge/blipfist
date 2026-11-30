import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getGameDeals } from "@/lib/providers/deals";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const gameId = searchParams.get("gameId");
  const region = (searchParams.get("region") ?? "US").toUpperCase();

  if (!gameId) {
    return NextResponse.json({ error: "gameId is required" }, { status: 400 });
  }

  const game = await prisma.game.findUnique({
    where: { id: gameId },
    select: { id: true, title: true },
  });

  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const deals = await getGameDeals(game.id, game.title, region);
  return NextResponse.json({ deals, region });
}
