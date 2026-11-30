import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { computeCommunityTier, TIER_ORDER, TIER_STYLES, type Tier } from "@/lib/tiers";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const series = await prisma.tierListSeries.findUnique({
    where: { slug },
    select: { title: true },
  });
  return {
    title: series ? `${series.title} Games Tier List` : "Tier list not found",
  };
}

export default async function TierListDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();

  const [series, otherSeries] = await Promise.all([
    prisma.tierListSeries.findUnique({
      where: { slug },
      include: {
        games: {
          orderBy: { order: "asc" },
          include: {
            game: {
              include: {
                libraryEntries: { select: { tier: true } },
              },
            },
          },
        },
      },
    }),
    prisma.tierListSeries.findMany({
      where: { slug: { not: slug } },
      take: 6,
      orderBy: { title: "asc" },
      include: { _count: { select: { games: true } } },
    }),
  ]);

  if (!series) notFound();

  let totalRankings = 0;
  const byTier: Record<
    Tier,
    Array<{ slug: string; title: string; coverUrl: string; ratingCount: number }>
  > = { S: [], A: [], B: [], C: [], D: [], F: [] };
  const unranked: Array<{ slug: string; title: string; coverUrl: string }> = [];

  for (const row of series.games) {
    const tiers = row.game.libraryEntries
      .map((e) => e.tier)
      .filter((t): t is string => Boolean(t));
    totalRankings += tiers.length;
    const commTier = computeCommunityTier(tiers);
    if (commTier) {
      byTier[commTier].push({
        slug: row.game.slug,
        title: row.game.title,
        coverUrl: row.game.coverUrl,
        ratingCount: tiers.length,
      });
    } else {
      unranked.push({
        slug: row.game.slug,
        title: row.game.title,
        coverUrl: row.game.coverUrl,
      });
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      <div className="space-y-3">
        <Link
          href="/tier-lists"
          className="inline-flex items-center gap-1 text-xs font-heading text-text-secondary hover:text-primary"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>All tier lists</span>
        </Link>

        <div>
          <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider uppercase">
            {series.title} GAMES TIER LIST
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Every {series.title} game, ranked S to F by Blipfist players. Based on {totalRankings}{" "}
            {totalRankings === 1 ? "ranking" : "rankings"}.
          </p>
        </div>
      </div>

      {/* S-F Stacked Tier Board */}
      <div className="rounded-md border border-border overflow-hidden divide-y divide-border bg-surface">
        {TIER_ORDER.map((tier) => {
          const style = TIER_STYLES[tier];
          const games = byTier[tier];
          return (
            <div key={tier} className="grid grid-cols-[72px_1fr] min-h-[104px]">
              <div
                style={{ backgroundColor: style.bg, color: style.text }}
                className="flex items-center justify-center font-pixel text-xl font-bold select-none"
              >
                {tier}
              </div>

              <div className="p-3 bg-surface-dark/60 flex flex-wrap gap-3 items-center">
                {games.length > 0 ? (
                  games.map((g) => (
                    <Link
                      key={g.slug}
                      href={`/games/${g.slug}`}
                      className="w-40 rounded-sm border border-border bg-surface hover:border-primary transition-colors overflow-hidden group"
                    >
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={g.coverUrl}
                          alt={g.title}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform"
                        />
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-bold text-text-primary line-clamp-1">
                          {g.title}
                        </p>
                        <p className="text-[11px] text-text-tertiary">
                          {g.ratingCount} {g.ratingCount === 1 ? "ranking" : "rankings"}
                        </p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-text-disabled italic px-2">
                    No games here yet
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Not Ranked Yet */}
      {unranked.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-sm text-text-secondary tracking-wider">
            NOT RANKED YET
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {unranked.map((g) => (
              <Link
                key={g.slug}
                href={`/games/${g.slug}`}
                className="rounded-sm border border-border bg-surface hover:border-primary transition-colors overflow-hidden"
              >
                <div className="aspect-video overflow-hidden">
                  <img src={g.coverUrl} alt={g.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-bold text-text-primary line-clamp-1">{g.title}</p>
                  <p className="text-[11px] text-text-tertiary">0 rankings</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CTA */}
      <div className="rounded-md border border-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-text-secondary">
          Disagree? Tap a game and rank it. Your ranking moves this list.
        </p>
        {!session?.user && (
          <Link
            href="/signup"
            className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold shrink-0"
          >
            SIGN UP FREE
          </Link>
        )}
      </div>

      {/* More Tier Lists */}
      <section className="space-y-3">
        <h2 className="font-heading text-sm text-text-secondary tracking-wider">
          MORE TIER LISTS
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {otherSeries.map((s) => (
            <Link
              key={s.slug}
              href={`/tier-lists/${s.slug}`}
              className="rounded-sm border border-border bg-surface p-3 hover:border-primary transition-colors"
            >
              <p className="font-heading text-xs text-text-primary line-clamp-1">{s.title}</p>
              <p className="text-[11px] text-text-tertiary mt-1">{s._count.games} games</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
