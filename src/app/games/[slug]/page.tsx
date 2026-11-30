import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getGameDeals } from "@/lib/providers/deals";
import {
  buildBlipfistVerdict,
  computeCommunityTier,
  computeRadarAverages,
  computeTierDistribution,
} from "@/lib/tiers";
import { GameDetailClient } from "@/components/GameDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const game = await prisma.game.findUnique({
    where: { slug },
    select: { title: true },
  });
  return {
    title: game ? `${game.title} tier & reviews` : "Game not found",
  };
}

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();

  const game = await prisma.game.findUnique({
    where: { slug },
    include: {
      libraryEntries: true,
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          likes: session?.user?.id
            ? { where: { userId: session.user.id }, select: { userId: true } }
            : false,
          _count: { select: { likes: true, comments: true } },
        },
      },
    },
  });

  if (!game) {
    notFound();
  }

  const tiers = game.libraryEntries
    .map((e) => e.tier)
    .filter((t): t is string => Boolean(t));
  const communityTier = computeCommunityTier(tiers);
  const distribution = computeTierDistribution(tiers);
  const radar = computeRadarAverages(game.libraryEntries);
  const statusCounts = {
    playing: game.libraryEntries.filter((e) => e.status === "Playing").length,
    completed: game.libraryEntries.filter((e) => e.status === "Completed").length,
    completed100: game.libraryEntries.filter((e) => e.status === "100% Completed").length,
    onHold: game.libraryEntries.filter((e) => e.status === "On Hold").length,
    dropped: game.libraryEntries.filter((e) => e.status === "Dropped").length,
  };

  const deals = await getGameDeals(game.id, game.title, "US");
  const verdict = buildBlipfistVerdict({
    title: game.title,
    communityTier,
    ratingCount: tiers.length,
    distribution,
    radar,
    statusCounts,
    cheapestDeal: deals[0] ?? null,
  });

  const userEntry = session?.user?.id
    ? game.libraryEntries.find((e) => e.userId === session.user.id) ?? null
    : null;

  const relatedRaw = await prisma.game.findMany({
    where: {
      id: { not: game.id },
      genres: { hasSome: game.genres.length > 0 ? game.genres : ["Action"] },
    },
    take: 6,
    orderBy: { viewCount: "desc" },
    include: { libraryEntries: { select: { tier: true } } },
  });

  return (
    <GameDetailClient
      game={{
        id: game.id,
        slug: game.slug,
        title: game.title,
        description: game.description,
        coverUrl: game.coverUrl,
        accentColor: game.accentColor,
        releaseDate: game.releaseDate ? game.releaseDate.toISOString() : null,
        releaseYear: game.releaseYear,
        developer: game.developer,
        publisher: game.publisher,
        officialUrl: game.officialUrl,
        status: game.status,
        esrbRating: game.esrbRating,
        genres: game.genres,
        platforms: game.platforms,
        tags: game.tags,
        screenshots: game.screenshots,
      }}
      communityTier={communityTier}
      ratingCount={tiers.length}
      distribution={distribution}
      radar={radar}
      statusCounts={statusCounts}
      verdict={verdict}
      initialDeals={deals.map((d) => ({
        ...d,
        fetchedAt: d.fetchedAt.toISOString(),
      }))}
      initialUserEntry={
        userEntry
          ? {
              status: userEntry.status,
              platform: userEntry.platform,
              ownership: userEntry.ownership,
              tier: userEntry.tier,
              storyScore: userEntry.storyScore,
              gameplayScore: userEntry.gameplayScore,
              graphicsScore: userEntry.graphicsScore,
              soundScore: userEntry.soundScore,
              performanceScore: userEntry.performanceScore,
            }
          : null
      }
      reviews={game.reviews.map((r) => ({
        id: r.id,
        tier: r.tier,
        status: r.status,
        platform: r.platform,
        body: r.body,
        hasSpoilers: r.hasSpoilers,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
        game: { slug: game.slug, title: game.title, coverUrl: game.coverUrl },
        likeCount: r._count.likes,
        commentCount: r._count.comments,
        likedByMe: Array.isArray(r.likes) && r.likes.length > 0,
      }))}
      relatedGames={relatedRaw.map((g) => ({
        slug: g.slug,
        title: g.title,
        coverUrl: g.coverUrl,
        releaseYear: g.releaseYear,
        genres: g.genres,
        communityTier: computeCommunityTier(
          g.libraryEntries.map((e) => e.tier).filter((t): t is string => Boolean(t))
        ),
      }))}
    />
  );
}
