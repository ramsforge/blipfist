import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { computeCommunityTier } from "@/lib/tiers";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const excludeSlug = searchParams.get("exclude");

  const candidates = await prisma.game.findMany({
    where: {
      isTrending: true,
      ...(excludeSlug ? { slug: { not: excludeSlug } } : {}),
    },
    include: {
      libraryEntries: { select: { tier: true } },
    },
  });

  const pool =
    candidates.length > 0
      ? candidates
      : await prisma.game.findMany({
          take: 12,
          include: { libraryEntries: { select: { tier: true } } },
        });

  if (pool.length === 0) {
    return NextResponse.json({ game: null });
  }

  const pick = pool[Math.floor(Math.random() * pool.length)];
  const communityTier = computeCommunityTier(
    pick.libraryEntries.map((e) => e.tier).filter((t): t is string => Boolean(t))
  );

  return NextResponse.json({
    game: {
      id: pick.id,
      slug: pick.slug,
      title: pick.title,
      coverUrl: pick.coverUrl,
      releaseYear: pick.releaseYear,
      genres: pick.genres,
      communityTier,
    },
  });
}
