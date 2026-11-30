import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { LIBRARY_PLATFORMS, LIBRARY_STATUSES, OWNERSHIP_OPTIONS, TIER_ORDER } from "@/lib/tiers";

const upsertSchema = z.object({
  gameId: z.string().min(1),
  status: z.enum(LIBRARY_STATUSES),
  platform: z.enum(LIBRARY_PLATFORMS).default("Not set"),
  ownership: z.enum(OWNERSHIP_OPTIONS).default("Not set"),
  tier: z.enum(TIER_ORDER).nullable().optional(),
  storyScore: z.number().int().min(0).max(10).nullable().optional(),
  gameplayScore: z.number().int().min(0).max(10).nullable().optional(),
  graphicsScore: z.number().int().min(0).max(10).nullable().optional(),
  soundScore: z.number().int().min(0).max(10).nullable().optional(),
  performanceScore: z.number().int().min(0).max(10).nullable().optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = upsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid library entry" },
      { status: 400 }
    );
  }

  const { gameId, ...rest } = parsed.data;
  const game = await prisma.game.findUnique({ where: { id: gameId }, select: { id: true } });
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const entry = await prisma.libraryEntry.upsert({
    where: {
      userId_gameId: {
        userId: session.user.id,
        gameId,
      },
    },
    update: {
      status: rest.status,
      platform: rest.platform,
      ownership: rest.ownership,
      tier: rest.tier ?? null,
      storyScore: rest.storyScore ?? null,
      gameplayScore: rest.gameplayScore ?? null,
      graphicsScore: rest.graphicsScore ?? null,
      soundScore: rest.soundScore ?? null,
      performanceScore: rest.performanceScore ?? null,
    },
    create: {
      userId: session.user.id,
      gameId,
      status: rest.status,
      platform: rest.platform,
      ownership: rest.ownership,
      tier: rest.tier ?? null,
      storyScore: rest.storyScore ?? null,
      gameplayScore: rest.gameplayScore ?? null,
      graphicsScore: rest.graphicsScore ?? null,
      soundScore: rest.soundScore ?? null,
      performanceScore: rest.performanceScore ?? null,
    },
  });

  return NextResponse.json({ entry });
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const gameId = searchParams.get("gameId");
  if (!gameId) {
    return NextResponse.json({ error: "gameId is required" }, { status: 400 });
  }

  await prisma.libraryEntry.deleteMany({
    where: { userId: session.user.id, gameId },
  });

  return NextResponse.json({ ok: true });
}
