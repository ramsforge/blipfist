import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { computeCommunityTier } from "@/lib/tiers";
import { FeedClient } from "@/components/FeedClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "For You",
};

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const sp = await searchParams;
  const session = await auth();
  const initialFilter = sp.type ?? "all";

  const [reviews, lists, rankings, comments, trendingGames, players, debate, myFollows] =
    await Promise.all([
      prisma.review.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          game: { select: { slug: true, title: true, coverUrl: true } },
          likes: session?.user?.id
            ? { where: { userId: session.user.id }, select: { userId: true } }
            : false,
          _count: { select: { likes: true, comments: true } },
        },
      }),
      prisma.gameList.findMany({
        take: 6,
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          items: {
            orderBy: { rank: "asc" },
            take: 4,
            include: { game: { select: { title: true, coverUrl: true } } },
          },
          _count: { select: { likes: true, comments: true } },
        },
      }),
      prisma.libraryEntry.findMany({
        where: { tier: { not: null } },
        take: 10,
        orderBy: { updatedAt: "desc" },
        include: {
          user: { select: { id: true, handle: true, name: true, image: true } },
          game: { select: { slug: true, title: true, coverUrl: true } },
        },
      }),
      prisma.reviewComment.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          review: { include: { game: { select: { title: true } } } },
        },
      }),
      prisma.game.findMany({
        where: { isTrending: true },
        take: 5,
        orderBy: { viewCount: "desc" },
        include: { libraryEntries: { select: { tier: true } } },
      }),
      prisma.user.findMany({
        take: 6,
        orderBy: { createdAt: "asc" },
        include: { _count: { select: { reviews: true, libraryEntries: true } } },
      }),
      prisma.debate.findFirst({
        where: { isActive: true },
        include: {
          games: {
            orderBy: { order: "asc" },
            take: 1,
            include: { game: { select: { id: true, slug: true, title: true, coverUrl: true } } },
          },
        },
      }),
      session?.user?.id
        ? prisma.follow.findMany({
            where: { followerId: session.user.id },
            select: { followingId: true },
          })
        : Promise.resolve([]),
    ]);

  const followedIds = new Set(myFollows.map((f) => f.followingId));

  let userDebateVoteTier: string | null = null;
  if (session?.user?.id && debate?.games[0]) {
    const vote = await prisma.debateVote.findUnique({
      where: {
        debateId_gameId_userId: {
          debateId: debate.id,
          gameId: debate.games[0].gameId,
          userId: session.user.id,
        },
      },
      select: { tier: true },
    });
    userDebateVoteTier = vote?.tier ?? null;
  }

  const activities = [
    ...reviews.map((r) => ({
      kind: "review" as const,
      id: `rev-${r.id}`,
      createdAt: r.createdAt.toISOString(),
      review: {
        id: r.id,
        tier: r.tier,
        status: r.status,
        platform: r.platform,
        body: r.body,
        hasSpoilers: r.hasSpoilers,
        createdAt: r.createdAt.toISOString(),
        user: r.user,
        game: r.game,
        likeCount: r._count.likes,
        commentCount: r._count.comments,
        likedByMe: Array.isArray(r.likes) && r.likes.length > 0,
      },
    })),
    ...lists.map((l) => ({
      kind: "list" as const,
      id: `list-${l.id}`,
      createdAt: l.updatedAt.toISOString(),
      list: {
        ...l,
        updatedAt: l.updatedAt.toISOString(),
      },
    })),
    ...rankings.map((r) => ({
      kind: "ranking" as const,
      id: `rank-${r.id}`,
      createdAt: r.updatedAt.toISOString(),
      user: r.user,
      game: r.game,
      tier: r.tier ?? "A",
      status: r.status,
      platform: r.platform,
    })),
    ...comments.map((c) => ({
      kind: "comment" as const,
      id: `cmt-${c.id}`,
      createdAt: c.createdAt.toISOString(),
      user: c.user,
      body: c.body,
      reviewId: c.reviewId,
      gameTitle: c.review.game.title,
    })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <FeedClient
        initialFilter={initialFilter}
        activities={activities}
        debatePrompt={
          debate
            ? {
                slug: debate.slug,
                title: debate.title,
                game: debate.games[0]
                  ? {
                      id: debate.games[0].game.id,
                      slug: debate.games[0].game.slug,
                      title: debate.games[0].game.title,
                      coverUrl: debate.games[0].game.coverUrl,
                      authorTakeTier: debate.games[0].authorTakeTier,
                      userVoteTier: userDebateVoteTier,
                    }
                  : null,
              }
            : null
        }
        trendingThisWeek={trendingGames.map((g) => ({
          slug: g.slug,
          title: g.title,
          communityTier: computeCommunityTier(
            g.libraryEntries.map((e) => e.tier).filter((t): t is string => Boolean(t))
          ),
        }))}
        playersToFollow={players
          .filter((p) => p.id !== session?.user?.id)
          .slice(0, 5)
          .map((p) => ({
            id: p.id,
            handle: p.handle,
            name: p.name,
            image: p.image,
            reviewCount: p._count.reviews,
            gameCount: p._count.libraryEntries,
            isFollowing: followedIds.has(p.id),
          }))}
      />
    </div>
  );
}
