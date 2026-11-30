import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { ReviewCard } from "@/components/ReviewCard";

export const dynamic = "force-dynamic";

export default async function UserReviewsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      reviews: {
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { handle: true, name: true, image: true } },
          game: { select: { slug: true, title: true, coverUrl: true } },
          likes: session?.user?.id
            ? { where: { userId: session.user.id }, select: { userId: true } }
            : false,
          _count: { select: { likes: true, comments: true } },
        },
      },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
      <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary">
        ← {user.name || user.handle}
      </Link>
      <h1 className="font-heading text-2xl text-text-primary">
        REVIEWS BY {(user.name || user.handle).toUpperCase()}
      </h1>
      <div className="space-y-3">
        {user.reviews.map((r) => (
          <ReviewCard
            key={r.id}
            review={{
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
            }}
          />
        ))}
        {user.reviews.length === 0 && (
          <p className="text-sm text-text-tertiary">No reviews yet.</p>
        )}
      </div>
    </div>
  );
}
