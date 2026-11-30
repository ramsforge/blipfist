import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { DebateDetailClient } from "@/components/DebateDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const debate = await prisma.debate.findUnique({
    where: { slug },
    select: { title: true },
  });
  return { title: debate?.title ?? "Debate not found" };
}

export default async function DebateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();

  const debate = await prisma.debate.findUnique({
    where: { slug },
    include: {
      games: {
        orderBy: { order: "asc" },
        include: { game: { select: { id: true, slug: true, title: true, coverUrl: true } } },
      },
      comments: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { handle: true, name: true, image: true } } },
      },
    },
  });

  if (!debate) notFound();

  const [voterGroups, userVotes] = await Promise.all([
    prisma.debateVote.groupBy({
      by: ["userId"],
      where: { debateId: debate.id },
    }),
    session?.user?.id
      ? prisma.debateVote.findMany({
          where: { debateId: debate.id, userId: session.user.id },
          select: { gameId: true, tier: true },
        })
      : Promise.resolve([]),
  ]);

  const userVoteMap = new Map(userVotes.map((v) => [v.gameId, v.tier]));

  return (
    <DebateDetailClient
      debate={{ slug: debate.slug, title: debate.title, subtitle: debate.subtitle }}
      initialVoterCount={voterGroups.length}
      games={debate.games.map((dg) => ({
        id: dg.game.id,
        slug: dg.game.slug,
        title: dg.game.title,
        coverUrl: dg.game.coverUrl,
        authorTakeTier: dg.authorTakeTier,
        userVoteTier: userVoteMap.get(dg.game.id) ?? null,
      }))}
      comments={debate.comments.map((c) => ({
        id: c.id,
        body: c.body,
        user: c.user,
      }))}
    />
  );
}
