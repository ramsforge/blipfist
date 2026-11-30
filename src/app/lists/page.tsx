import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ListsHubClient } from "@/components/ListsHubClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lists",
};

export default async function ListsPage() {
  const [lists, games] = await Promise.all([
    prisma.gameList.findMany({
      orderBy: [{ likes: { _count: "desc" } }, { updatedAt: "desc" }],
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
    prisma.game.findMany({
      orderBy: { title: "asc" },
      select: { id: true, title: true, releaseYear: true },
    }),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <ListsHubClient lists={lists} gameOptions={games} />
    </div>
  );
}
