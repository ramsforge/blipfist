import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { ReviewDetailClient } from "@/components/ReviewDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, handle: true } },
      game: { select: { title: true } },
    },
  });
  return {
    title: review
      ? `${review.user.name || review.user.handle} reviewed ${review.game.title}`
      : "Review not found",
  };
}

export default async function ReviewDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  const review = await prisma.review.findUnique({
    where: { id },
    include: {
      user: { select: { handle: true, name: true, image: true } },
      game: {
        select: { slug: true, title: true, coverUrl: true, releaseYear: true, genres: true },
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
            include: { user: { select: { handle: true, name: true, image: true } } },
          },
        },
      },
      _count: { select: { likes: true } },
    },
  });

  if (!review) notFound();

  return (
    <ReviewDetailClient
      review={{
        id: review.id,
        tier: review.tier,
        status: review.status,
        platform: review.platform,
        body: review.body,
        hasSpoilers: review.hasSpoilers,
        createdAt: review.createdAt.toISOString(),
        user: review.user,
        game: review.game,
        radar: {
          story: review.storyScore,
          gameplay: review.gameplayScore,
          graphics: review.graphicsScore,
          sound: review.soundScore,
          performance: review.performanceScore,
        },
      }}
      initialLikeCount={review._count.likes}
      initialLiked={Array.isArray(review.likes) && review.likes.length > 0}
      comments={review.comments.map((c) => ({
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
