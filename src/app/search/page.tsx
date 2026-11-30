import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { searchAndImportExternalGames } from "@/lib/providers/catalog";
import { computeCommunityTier } from "@/lib/tiers";
import { SearchClient } from "@/components/SearchClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const activeTab = sp.tab ?? "all";
  const session = await auth();

  let gameRows = await prisma.game.findMany({
    where: query
      ? {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { developer: { contains: query, mode: "insensitive" } },
          ],
        }
      : undefined,
    take: 24,
    orderBy: { viewCount: "desc" },
    include: { libraryEntries: { select: { tier: true } } },
  });

  if (query && gameRows.length === 0) {
    const imported = await searchAndImportExternalGames(query);
    if (imported > 0) {
      gameRows = await prisma.game.findMany({
        where: {
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { developer: { contains: query, mode: "insensitive" } },
          ],
        },
        take: 24,
        include: { libraryEntries: { select: { tier: true } } },
      });
    }
  }

  const [players, lists, reviews] = await Promise.all([
    prisma.user.findMany({
      where: query
        ? {
            OR: [
              { handle: { contains: query, mode: "insensitive" } },
              { name: { contains: query, mode: "insensitive" } },
            ],
          }
        : undefined,
      take: 12,
      include: { _count: { select: { reviews: true, libraryEntries: true } } },
    }),
    prisma.gameList.findMany({
      where: query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { description: { contains: query, mode: "insensitive" } },
            ],
          }
        : undefined,
      take: 12,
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
    prisma.review.findMany({
      where: query
        ? {
            OR: [
              { body: { contains: query, mode: "insensitive" } },
              { game: { title: { contains: query, mode: "insensitive" } } },
            ],
          }
        : undefined,
      take: 12,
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
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <SearchClient
        query={query}
        activeTab={activeTab}
        games={gameRows.map((g) => ({
          slug: g.slug,
          title: g.title,
          coverUrl: g.coverUrl,
          releaseYear: g.releaseYear,
          platforms: g.platforms,
          genres: g.genres,
          communityTier: computeCommunityTier(
            g.libraryEntries.map((e) => e.tier).filter((t): t is string => Boolean(t))
          ),
        }))}
        players={players.map((p) => ({
          handle: p.handle,
          name: p.name,
          image: p.image,
          bio: p.bio,
          reviewCount: p._count.reviews,
          libraryCount: p._count.libraryEntries,
        }))}
        lists={lists}
        reviews={reviews.map((r) => ({
          id: r.id,
          tier: r.tier,
          status: r.status,
          platform: r.platform,
          body: r.body,
          hasSpoilers: r.hasSpoilers,
          createdAt: r.createdAt,
          user: r.user,
          game: r.game,
          likeCount: r._count.likes,
          commentCount: r._count.comments,
          likedByMe: Array.isArray(r.likes) && r.likes.length > 0,
        }))}
      />
    </div>
  );
}
