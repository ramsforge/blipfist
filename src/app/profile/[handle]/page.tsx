import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { GameCard } from "@/components/GameCard";
import { ListCard } from "@/components/ListCard";
import { ProfileFollowShareButtons } from "@/components/ProfileFollowShareButtons";
import { RadarChart } from "@/components/RadarChart";
import { ReviewCard } from "@/components/ReviewCard";
import { MiniRadarIcon } from "@/components/TierBadge";
import {
  computeRadarAverages,
  computeTierDistribution,
  TIER_ORDER,
  TIER_POINTS,
  TIER_STYLES,
  type Tier,
} from "@/lib/tiers";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const user = await prisma.user.findUnique({
    where: { handle },
    select: { name: true, handle: true },
  });
  return {
    title: user ? `${user.name || user.handle} (@${user.handle})` : "Player not found",
  };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const session = await auth();

  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      libraryEntries: {
        include: { game: true },
        orderBy: { updatedAt: "desc" },
      },
      reviews: {
        take: 4,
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
      gameLists: {
        take: 4,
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
      _count: {
        select: {
          followers: true,
          following: true,
          libraryEntries: true,
          reviews: true,
          gameLists: true,
          reviewLikes: true,
          gameListLikes: true,
          reviewComments: true,
          gameListComments: true,
        },
      },
    },
  });

  if (!user) notFound();

  const isFollowing = session?.user?.id
    ? Boolean(
        await prisma.follow.findUnique({
          where: {
            followerId_followingId: {
              followerId: session.user.id,
              followingId: user.id,
            },
          },
        })
      )
    : false;

  const rankedEntries = user.libraryEntries.filter((e) => Boolean(e.tier));
  const distribution = computeTierDistribution(
    rankedEntries.map((e) => e.tier!).filter(Boolean)
  );
  const radar = computeRadarAverages(user.libraryEntries);
  const maxDist = Math.max(1, ...Object.values(distribution));

  const topRated = [...rankedEntries]
    .sort((a, b) => (TIER_POINTS[b.tier as Tier] ?? 0) - (TIER_POINTS[a.tier as Tier] ?? 0))
    .slice(0, 6);

  const joinedLabel = user.createdAt.toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const totalLikes = user._count.reviewLikes + user._count.gameListLikes;
  const totalComments = user._count.reviewComments + user._count.gameListComments;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* Profile Header Card */}
      <section className="rounded-md border border-border bg-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <img
            src={user.image || "/avatars/cat-violet.svg"}
            alt={user.name || user.handle}
            className="w-20 h-20 rounded-sm border border-border-light shrink-0"
          />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-xl sm:text-2xl text-text-primary">
                {user.name || user.handle}
              </h1>
              <MiniRadarIcon className="w-5 h-5" />
            </div>
            <p className="text-xs text-primary font-mono">@{user.handle}</p>
            {user.bio && <p className="text-sm text-text-secondary max-w-xl">{user.bio}</p>}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-tertiary pt-1">
              <span>Joined {joinedLabel}</span>
              <Link href={`/profile/${user.handle}/followers`} className="hover:text-primary">
                <strong className="text-text-primary">{user._count.followers}</strong> followers
              </Link>
              <Link href={`/profile/${user.handle}/following`} className="hover:text-primary">
                <strong className="text-text-primary">{user._count.following}</strong> following
              </Link>
              <Link
                href={`/year/2026/${user.handle}`}
                className="text-primary hover:underline font-heading"
              >
                2026 in tiers →
              </Link>
            </div>
          </div>
        </div>

        <ProfileFollowShareButtons
          handle={user.handle}
          isSelf={session?.user?.id === user.id}
          initialFollowing={isFollowing}
          initialFollowerCount={user._count.followers}
        />
      </section>

      {/* 5 Stat-Card Navigation Links */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Library", value: user._count.libraryEntries, href: `/library/${user.id}` },
          { label: "Reviews", value: user._count.reviews, href: `/reviews/user/${user.id}` },
          { label: "Lists", value: user._count.gameLists, href: `/lists/user/${user.id}` },
          { label: "Likes", value: totalLikes, href: `/likes/user/${user.id}` },
          { label: "Comments", value: totalComments, href: `/comments/user/${user.id}` },
        ].map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-md border border-border bg-surface hover:border-primary/70 p-3.5 transition-colors"
          >
            <p className="font-pixel text-lg text-primary">
              {stat.value > 0 ? stat.value : "–"}
            </p>
            <p className="font-heading text-xs text-text-secondary mt-1">{stat.label}</p>
          </Link>
        ))}
      </section>

      {/* 2-Column Body */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
        <div className="space-y-8">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm text-text-primary tracking-wider">TOP RATED</h2>
              <Link
                href={`/library/${user.id}`}
                className="text-xs font-heading text-primary hover:underline"
              >
                View library →
              </Link>
            </div>
            {topRated.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {topRated.map((e) => (
                  <GameCard
                    key={e.id}
                    game={{
                      slug: e.game.slug,
                      title: e.game.title,
                      coverUrl: e.game.coverUrl,
                      releaseYear: e.game.releaseYear,
                      genres: e.game.genres,
                      communityTier: e.tier,
                    }}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-tertiary">No ranked games yet.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-primary tracking-wider">
              RECENT REVIEWS
            </h2>
            {user.reviews.length > 0 ? (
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
              </div>
            ) : (
              <p className="text-xs text-text-tertiary">No reviews yet.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-primary tracking-wider">LISTS</h2>
            {user.gameLists.length > 0 ? (
              <div className="space-y-3">
                {user.gameLists.map((l) => (
                  <ListCard key={l.id} list={l} />
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-tertiary">No lists yet.</p>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-md border border-border bg-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xs text-text-secondary tracking-wider">
                RATING STATS
              </h2>
              <span className="text-xs text-text-tertiary">{rankedEntries.length} ranked</span>
            </div>

            <RadarChart scores={radar} size="md" />

            <div className="space-y-1.5 pt-2 border-t border-divider">
              {TIER_ORDER.map((t) => {
                const count = distribution[t];
                const style = TIER_STYLES[t];
                const pct = Math.round((count / maxDist) * 100);
                return (
                  <div key={t} className="flex items-center gap-2 text-xs">
                    <span
                      style={{ backgroundColor: style.bg, color: style.text }}
                      className="w-5 h-5 rounded-xs font-pixel text-[10px] inline-flex items-center justify-center shrink-0"
                    >
                      {t}
                    </span>
                    <div className="flex-1 h-2 rounded-xs bg-surface-dark overflow-hidden">
                      <div
                        style={{
                          width: `${count > 0 ? Math.max(8, pct) : 0}%`,
                          backgroundColor: style.bg,
                        }}
                        className="h-full"
                      />
                    </div>
                    <span className="w-6 text-right text-text-secondary font-mono">{count}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-md border border-border bg-surface p-5 space-y-3">
            <h2 className="font-heading text-xs text-text-secondary tracking-wider">
              CONNECTED APPS
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-xs bg-surface-dark border border-divider">
                <span className="text-text-primary font-medium">Discord</span>
                <span className="text-text-tertiary">OAuth ready</span>
              </div>
              <div className="flex items-center justify-between py-1.5 px-2.5 rounded-xs bg-surface-dark border border-divider">
                <span className="text-text-primary font-medium">Steam</span>
                <span className="text-primary">Coming soon</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
