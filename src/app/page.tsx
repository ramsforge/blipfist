import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { getHomeCatalogSections } from "@/lib/queries/games";
import { CarouselSection } from "@/components/CarouselSection";
import { InsertCoinWidget } from "@/components/InsertCoinWidget";
import { ListCard } from "@/components/ListCard";
import { ReviewCard } from "@/components/ReviewCard";
import { TierBadge } from "@/components/TierBadge";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const session = await auth();

  const [
    homeCatalog,
    debate,
    popularLists,
    recentReviews,
  ] = await Promise.all([
    getHomeCatalogSections(),
    prisma.debate.findFirst({
      where: { isActive: true },
      include: {
        games: {
          orderBy: { order: "asc" },
          take: 6,
          include: { game: { select: { slug: true, title: true, coverUrl: true } } },
        },
        _count: { select: { votes: true } },
      },
    }),
    prisma.gameList.findMany({
      take: 4,
      orderBy: [{ likes: { _count: "desc" } }, { updatedAt: "desc" }],
      include: {
        user: { select: { handle: true, name: true, image: true } },
        items: {
          orderBy: { rank: "asc" },
          take: 4,
          include: { game: { select: { title: true, coverUrl: true } } },
        },
        _count: { select: { likes: true, comments: true } },
      },
    }),
    prisma.review.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { handle: true, name: true, image: true } },
        game: { select: { slug: true, title: true, coverUrl: true } },
        likes: session?.user?.id
          ? { where: { userId: session.user.id }, select: { userId: true } }
          : false,
        _count: { select: { likes: true, comments: true } },
      },
    }),
  ]);

  const { trending, recent, upcoming, spotlight } = homeCatalog;
  const randomSeed = trending[0] ?? null;

  let debateVoterCount = 0;
  if (debate) {
    const voters = await prisma.debateVote.groupBy({
      by: ["userId"],
      where: { debateId: debate.id },
    });
    debateVoterCount = voters.length;
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-8">
      {/* 1. Today's Debate Banner */}
      {debate && (
        <Link
          href={`/d/${debate.slug}`}
          className="group block rounded-md border border-primary/50 bg-gradient-to-r from-surface via-surface-dark to-primary/10 p-4 sm:p-5 hover:border-primary transition-all"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-block font-pixel text-[10px] text-primary tracking-wider">
                TODAY&apos;S DEBATE
              </span>
              <h2 className="font-heading text-lg sm:text-xl text-text-primary group-hover:text-primary transition-colors">
                {debate.title}
              </h2>
              <p className="text-xs text-text-secondary">
                {debateVoterCount} {debateVoterCount === 1 ? "vote" : "votes"} · Vote now →
              </p>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 shrink-0">
              {debate.games.map((dg) => (
                <div
                  key={dg.id}
                  className="w-24 aspect-video rounded-xs overflow-hidden border border-border-light bg-surface-dark"
                >
                  <img
                    src={dg.game.coverUrl}
                    alt={dg.game.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </Link>
      )}

      {/* 2. Hero Onboarding Card */}
      {!session?.user && (
        <section className="rounded-md border border-border bg-surface arcade-grid-bg p-6 sm:p-8 space-y-6">
          <div className="max-w-3xl space-y-3">
            <h1 className="font-heading text-2xl sm:text-4xl text-text-primary tracking-wide leading-tight">
              RANK EVERY GAME YOU&apos;VE PLAYED, S TO F.
            </h1>
            <p className="text-sm sm:text-base text-text-secondary">
              Track your library, rate the parts that matter and compare tiers with other players.
              Free.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors"
              >
                <span>SIGN UP FREE</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center px-5 py-2.5 rounded-sm border border-border-light bg-surface-dark text-text-primary font-heading text-xs hover:border-primary/70 transition-colors"
              >
                LOG IN
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-divider">
            <div className="flex items-start gap-3">
              <TierBadge tier="S" size="md" />
              <div>
                <h3 className="font-heading text-xs text-text-primary tracking-wider">1. RANK</h3>
                <p className="text-xs text-text-tertiary mt-1">
                  Drop every game you play into a tier, S to F.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <TierBadge tier="A" size="md" />
              <div>
                <h3 className="font-heading text-xs text-text-primary tracking-wider">2. REVIEW</h3>
                <p className="text-xs text-text-tertiary mt-1">
                  Score story, gameplay, graphics, sound and performance.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <TierBadge tier="B" size="md" />
              <div>
                <h3 className="font-heading text-xs text-text-primary tracking-wider">3. SHARE</h3>
                <p className="text-xs text-text-tertiary mt-1">
                  Post tier lists and see where your friends land.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. Spotlight Banner + Embedded Search */}
      {spotlight && (
        <section
          className="rounded-md border border-border p-5 sm:p-6 space-y-5"
          style={{
            background: `linear-gradient(125deg, #11171d 0%, #080c10 60%, ${spotlight.accentColor}28 100%)`,
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-heading">
                <span className="px-2 py-0.5 rounded-xs bg-primary/20 border border-primary/50 text-primary">
                  SPOTLIGHT
                </span>
                {spotlight.genres[0] && (
                  <span className="px-2 py-0.5 rounded-xs bg-surface-light text-text-secondary">
                    {spotlight.genres[0].toUpperCase()}
                  </span>
                )}
                {spotlight.releaseYear && (
                  <span className="px-2 py-0.5 rounded-xs bg-surface-light text-text-secondary">
                    {spotlight.releaseYear}
                  </span>
                )}
              </div>

              <Link href={`/games/${spotlight.slug}`} className="block group">
                <h2 className="font-heading text-2xl sm:text-3xl text-text-primary group-hover:text-primary transition-colors">
                  {spotlight.title}
                </h2>
              </Link>

              <p className="text-sm text-text-secondary line-clamp-3">
                {spotlight.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {spotlight.communityTier && <TierBadge tier={spotlight.communityTier} size="md" />}
                <div className="text-xs text-text-secondary">
                  {spotlight.communityTier ? (
                    <span>
                      Community tier <strong>{spotlight.communityTier}</strong> ·{" "}
                      {spotlight.ratingCount} ratings
                    </span>
                  ) : (
                    <span>No community ratings yet</span>
                  )}
                  <span className="text-text-tertiary">
                    {" "}
                    · {spotlight.statusCounts.playing} playing
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/games/${spotlight.slug}`}
              className="block aspect-video rounded-md overflow-hidden border border-border-light hover:border-primary transition-colors"
            >
              <img
                src={spotlight.coverUrl}
                alt={spotlight.title}
                className="w-full h-full object-cover"
              />
            </Link>
          </div>

          <form
            action="/games"
            method="GET"
            role="search"
            className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-divider"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                name="q"
                placeholder="Search games…"
                className="w-full rounded-sm border border-border bg-bg-dark pl-9 pr-3 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors cursor-pointer"
            >
              SEARCH
            </button>
          </form>
        </section>
      )}

      {/* 4. Main + Sidebar Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="space-y-10 min-w-0">
          <CarouselSection
            title="Trending now"
            seeAllHref="/games?tab=trending"
            games={trending}
          />

          <CarouselSection
            title="New releases"
            seeAllHref="/games?tab=recent"
            games={recent}
          />

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base sm:text-lg text-text-primary tracking-wider uppercase">
                Popular lists
              </h2>
              <Link
                href="/lists"
                className="text-xs font-heading text-primary hover:text-primary-light transition-colors"
              >
                See all →
              </Link>
            </div>
            <div className="space-y-3">
              {popularLists.map((list) => (
                <ListCard key={list.id} list={list} />
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base sm:text-lg text-text-primary tracking-wider uppercase">
                Recent reviews
              </h2>
              <Link
                href="/feed?type=reviews"
                className="text-xs font-heading text-primary hover:text-primary-light transition-colors"
              >
                See all →
              </Link>
            </div>
            <div className="space-y-3">
              {recentReviews.map((r) => (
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
          </section>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-20">
          {!session?.user ? (
            <div className="rounded-md border border-border bg-surface p-4 space-y-3">
              <h3 className="font-heading text-sm text-primary tracking-wider">JOIN BLIPFIST</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Track what you play, rank games into tiers, write reviews and build lists to share.
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/signup"
                  className="text-center py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors"
                >
                  CREATE ACCOUNT
                </Link>
                <Link
                  href="/login"
                  className="text-center py-2 rounded-sm border border-border text-text-primary font-heading text-xs hover:border-primary/60 transition-colors"
                >
                  LOG IN
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={session.user.image || "/avatars/cat-teal.svg"}
                  alt={session.user.name || session.user.handle}
                  className="w-9 h-9 rounded-xs"
                />
                <div>
                  <p className="font-bold text-sm text-text-primary">{session.user.name}</p>
                  <p className="text-xs text-text-tertiary">@{session.user.handle}</p>
                </div>
              </div>
              <Link
                href={`/profile/${session.user.handle}`}
                className="block text-center py-2 rounded-sm border border-primary/50 text-primary font-heading text-xs hover:bg-primary/10 transition-colors"
              >
                VIEW PROFILE & LIBRARY
              </Link>
            </div>
          )}

          <InsertCoinWidget initialGame={randomSeed} />
        </aside>
      </div>

      {/* 5. Coming soon */}
      <CarouselSection
        title="Coming soon"
        seeAllHref="/games?tab=upcoming"
        games={upcoming}
        showFullDate
      />

      {/* 6. Bottom CTA */}
      <section className="rounded-md border border-border bg-surface p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-heading text-lg text-text-primary tracking-wider">
            LOOKING FOR SOMETHING SPECIFIC?
          </h2>
          <p className="text-sm text-text-secondary">
            Browse the full catalog with filters for genre, platform, release year and rating.
          </p>
        </div>

        <Link
          href="/games"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors shrink-0"
        >
          <span>BROWSE ALL GAMES</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
}
