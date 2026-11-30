import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Game tier lists",
};

export default async function TierListsPage() {
  const series = await prisma.tierListSeries.findMany({
    orderBy: { title: "asc" },
    include: {
      games: {
        orderBy: { order: "asc" },
        take: 4,
        include: { game: { select: { title: true, coverUrl: true } } },
      },
      _count: { select: { games: true } },
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
          GAME TIER LISTS
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Every series, ranked S to F by Blipfist players. Rank the games you&apos;ve played and
          move the list.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {series.map((s) => (
          <Link
            key={s.slug}
            href={`/tier-lists/${s.slug}`}
            className="group rounded-md border border-border bg-surface hover:border-primary/70 p-4 space-y-3 transition-all"
          >
            <div className="grid grid-cols-2 grid-rows-2 gap-1 aspect-video rounded-sm overflow-hidden bg-surface-dark border border-divider">
              {[0, 1, 2, 3].map((idx) => {
                const entry = s.games[idx];
                return entry ? (
                  <img
                    key={idx}
                    src={entry.game.coverUrl}
                    alt={entry.game.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div key={idx} className="w-full h-full bg-surface-light/30" />
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base text-text-primary group-hover:text-primary transition-colors">
                {s.title}
              </h2>
              <span className="text-xs text-text-tertiary shrink-0">
                {s._count.games} games
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
