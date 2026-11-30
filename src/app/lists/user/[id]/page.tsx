import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { ListCard } from "@/components/ListCard";

export const dynamic = "force-dynamic";

export default async function UserListsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      gameLists: {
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
      },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-5">
      <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary">
        ← {user.name || user.handle}
      </Link>
      <h1 className="font-heading text-2xl text-text-primary">
        LISTS BY {(user.name || user.handle).toUpperCase()}
      </h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {user.gameLists.map((l) => (
          <ListCard key={l.id} list={l} />
        ))}
        {user.gameLists.length === 0 && (
          <p className="text-sm text-text-tertiary">No lists created yet.</p>
        )}
      </div>
    </div>
  );
}
