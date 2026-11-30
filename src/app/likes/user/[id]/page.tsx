import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ListCard } from "@/components/ListCard";
import { ReviewCard } from "@/components/ReviewCard";

export const dynamic = "force-dynamic";

export default async function UserLikesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      reviewLikes: {
        orderBy: { createdAt: "desc" },
        include: {
          review: {
            include: {
              user: { select: { handle: true, name: true, image: true } },
              game: { select: { slug: true, title: true, coverUrl: true } },
              _count: { select: { likes: true, comments: true } },
            },
          },
        },
      },
      gameListLikes: {
        orderBy: { createdAt: "desc" },
        include: {
          list: {
            include: {
              user: { select: { handle: true, name: true, image: true } },
              items: {
                orderBy: { rank: "asc" },
                take: 4,
                include: { game: { select: { title: true, coverUrl: true } } },
              },
              _count: { select: { likes: true, comments: true } },
            },
          },
        },
      },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary">
        ← {user.name || user.handle}
      </Link>
      <h1 className="font-heading text-2xl text-text-primary">
        LIKES BY {(user.name || user.handle).toUpperCase()}
      </h1>

      <section className="space-y-3">
        <h2 className="font-heading text-xs text-text-secondary">LIKED REVIEWS</h2>
        <div className="space-y-3">
          {user.reviewLikes.map((rl) => (
            <ReviewCard
              key={rl.reviewId}
              review={{
                id: rl.review.id,
                tier: rl.review.tier,
                status: rl.review.status,
                platform: rl.review.platform,
                body: rl.review.body,
                hasSpoilers: rl.review.hasSpoilers,
                createdAt: rl.review.createdAt,
                user: rl.review.user,
                game: rl.review.game,
                likeCount: rl.review._count.likes,
                commentCount: rl.review._count.comments,
              }}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-heading text-xs text-text-secondary">LIKED LISTS</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {user.gameListLikes.map((ll) => (
            <ListCard key={ll.listId} list={ll.list} />
          ))}
        </div>
      </section>
    </div>
  );
}
