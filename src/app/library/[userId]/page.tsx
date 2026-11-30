import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { LibraryBoardClient } from "@/components/LibraryBoardClient";
import { MiniRadarIcon } from "@/components/TierBadge";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Library",
};

export default async function UserLibraryPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      libraryEntries: {
        orderBy: { updatedAt: "desc" },
        include: { game: { select: { id: true, slug: true, title: true, coverUrl: true } } },
      },
      reviews: { select: { gameId: true } },
    },
  });

  if (!user) notFound();

  const reviewedGameIds = new Set(user.reviews.map((r) => r.gameId));
  const sCount = user.libraryEntries.filter((e) => e.tier === "S").length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MiniRadarIcon className="w-8 h-8" />
          <div>
            <h1 className="font-heading text-2xl text-text-primary tracking-wider">LIBRARY</h1>
            <p className="text-xs text-text-secondary mt-0.5">
              <Link href={`/profile/${user.handle}`} className="text-primary hover:underline">
                {user.name || user.handle}
              </Link>{" "}
              · {user.libraryEntries.length} games · {sCount} in S
            </p>
          </div>
        </div>
      </div>

      <LibraryBoardClient
        entries={user.libraryEntries.map((e) => ({
          id: e.id,
          status: e.status,
          platform: e.platform,
          tier: e.tier,
          hasReview: reviewedGameIds.has(e.gameId),
          game: {
            slug: e.game.slug,
            title: e.game.title,
            coverUrl: e.game.coverUrl,
          },
        }))}
      />
    </div>
  );
}
