import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function UserCommentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      reviewComments: {
        orderBy: { createdAt: "desc" },
        include: {
          review: { include: { game: { select: { title: true } } } },
        },
      },
      gameListComments: {
        orderBy: { createdAt: "desc" },
        include: { list: { select: { title: true } } },
      },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary">
        ← {user.name || user.handle}
      </Link>
      <h1 className="font-heading text-2xl text-text-primary">
        COMMENTS BY {(user.name || user.handle).toUpperCase()}
      </h1>

      <div className="space-y-3">
        {user.reviewComments.map((c) => (
          <Link
            key={c.id}
            href={`/reviews/${c.reviewId}#comment-${c.id}`}
            className="block rounded-md border border-border bg-surface p-4 hover:border-primary"
          >
            <p className="text-xs text-text-tertiary">
              On {c.review.game.title} review · {formatRelativeTime(c.createdAt)}
            </p>
            <p className="text-sm text-text-secondary mt-1">{c.body}</p>
          </Link>
        ))}

        {user.gameListComments.map((c) => (
          <Link
            key={c.id}
            href={`/lists/${c.listId}#comments`}
            className="block rounded-md border border-border bg-surface p-4 hover:border-primary"
          >
            <p className="text-xs text-text-tertiary">
              On list &ldquo;{c.list.title}&rdquo; · {formatRelativeTime(c.createdAt)}
            </p>
            <p className="text-sm text-text-secondary mt-1">{c.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
