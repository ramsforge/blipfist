import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function FollowingPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      following: {
        include: {
          following: { select: { handle: true, name: true, image: true, bio: true } },
        },
      },
    },
  });
  if (!user) notFound();

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">
      <Link href={`/profile/${user.handle}`} className="text-xs font-heading text-primary">
        ← @{user.handle}
      </Link>
      <h1 className="font-heading text-2xl text-text-primary">FOLLOWING</h1>
      <div className="space-y-2.5">
        {user.following.map((f) => (
          <Link
            key={f.following.handle}
            href={`/profile/${f.following.handle}`}
            className="flex items-center gap-3 rounded-md border border-border bg-surface p-3.5 hover:border-primary"
          >
            <img
              src={f.following.image || "/avatars/cat-teal.svg"}
              alt={f.following.handle}
              className="w-9 h-9 rounded-xs"
            />
            <div>
              <p className="font-bold text-sm text-text-primary">
                {f.following.name || f.following.handle}
              </p>
              <p className="text-xs text-text-tertiary">@{f.following.handle}</p>
            </div>
          </Link>
        ))}
        {user.following.length === 0 && (
          <p className="text-xs text-text-tertiary">Not following anyone yet.</p>
        )}
      </div>
    </div>
  );
}
