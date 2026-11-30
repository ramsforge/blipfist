import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { computeCommunityTier } from "@/lib/tiers";
import { ListDetailClient } from "@/components/ListDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const list = await prisma.gameList.findUnique({
    where: { id },
    select: { title: true },
  });
  return { title: list?.title ?? "List not found" };
}

export default async function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  const list = await prisma.gameList.findUnique({
    where: { id },
    include: {
      user: { select: { handle: true, name: true, image: true } },
      items: {
        orderBy: { rank: "asc" },
        include: {
          game: {
            include: { libraryEntries: { select: { tier: true } } },
          },
        },
      },
      likes: session?.user?.id
        ? { where: { userId: session.user.id }, select: { userId: true } }
        : false,
      comments: {
        where: { parentId: null },
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          replies: {
            orderBy: { createdAt: "asc" },
            include: {
              user: { select: { handle: true, name: true, image: true } },
            },
          },
        },
      },
      _count: { select: { likes: true } },
    },
  });

  if (!list) notFound();

  return (
    <ListDetailClient
      list={{
        id: list.id,
        title: list.title,
        description: list.description,
        updatedAt: list.updatedAt.toISOString(),
        user: list.user,
        items: list.items.map((item) => ({
          id: item.id,
          rank: item.rank,
          note: item.note,
          game: {
            slug: item.game.slug,
            title: item.game.title,
            coverUrl: item.game.coverUrl,
            releaseYear: item.game.releaseYear,
            genres: item.game.genres,
            communityTier: computeCommunityTier(
              item.game.libraryEntries.map((e) => e.tier).filter((t): t is string => Boolean(t))
            ),
          },
        })),
      }}
      initialLikeCount={list._count.likes}
      initialLiked={Array.isArray(list.likes) && list.likes.length > 0}
      comments={list.comments.map((c) => ({
        id: c.id,
        body: c.body,
        createdAt: c.createdAt.toISOString(),
        user: c.user,
        replies: c.replies.map((r) => ({
          id: r.id,
          body: r.body,
          createdAt: r.createdAt.toISOString(),
          user: r.user,
          replies: [],
        })),
      }))}
    />
  );
}
