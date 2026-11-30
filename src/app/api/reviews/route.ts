import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { LIBRARY_PLATFORMS, LIBRARY_STATUSES, TIER_ORDER } from "@/lib/tiers";

const reviewSchema = z.object({
  gameId: z.string().min(1),
  tier: z.enum(TIER_ORDER),
  status: z.enum(LIBRARY_STATUSES).default("Completed"),
  platform: z.enum(LIBRARY_PLATFORMS).default("PC"),
  storyScore: z.number().int().min(0).max(10).nullable().optional(),
  gameplayScore: z.number().int().min(0).max(10).nullable().optional(),
  graphicsScore: z.number().int().min(0).max(10).nullable().optional(),
  soundScore: z.number().int().min(0).max(10).nullable().optional(),
  performanceScore: z.number().int().min(0).max(10).nullable().optional(),
  body: z.string().trim().min(10, "Review must be at least 10 characters").max(5000),
  hasSpoilers: z.boolean().default(false),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const limit = checkRateLimit(`review:${session.user.id}:${getClientIp(req)}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Slow down a bit before posting another review." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review input" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const [review] = await prisma.$transaction([
    prisma.review.create({
      data: {
        userId: session.user.id,
        gameId: data.gameId,
        tier: data.tier,
        status: data.status,
        platform: data.platform,
        storyScore: data.storyScore ?? null,
        gameplayScore: data.gameplayScore ?? null,
        graphicsScore: data.graphicsScore ?? null,
        soundScore: data.soundScore ?? null,
        performanceScore: data.performanceScore ?? null,
        body: data.body,
        hasSpoilers: data.hasSpoilers,
      },
      include: {
        user: { select: { id: true, handle: true, name: true, image: true } },
      },
    }),
    prisma.libraryEntry.upsert({
      where: { userId_gameId: { userId: session.user.id, gameId: data.gameId } },
      update: {
        tier: data.tier,
        status: data.status,
        platform: data.platform,
        storyScore: data.storyScore ?? null,
        gameplayScore: data.gameplayScore ?? null,
        graphicsScore: data.graphicsScore ?? null,
        soundScore: data.soundScore ?? null,
        performanceScore: data.performanceScore ?? null,
      },
      create: {
        userId: session.user.id,
        gameId: data.gameId,
        tier: data.tier,
        status: data.status,
        platform: data.platform,
        storyScore: data.storyScore ?? null,
        gameplayScore: data.gameplayScore ?? null,
        graphicsScore: data.graphicsScore ?? null,
        soundScore: data.soundScore ?? null,
        performanceScore: data.performanceScore ?? null,
      },
    }),
  ]);

  return NextResponse.json({ review }, { status: 201 });
}
