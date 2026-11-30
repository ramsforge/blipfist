"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import {
  ChevronLeft,
  ExternalLink,
  Image as ImageIcon,
  MoreHorizontal,
  Plus,
  X,
} from "lucide-react";
import {
  AddToLibraryModal,
  type ExistingLibraryEntry,
} from "@/components/AddToLibraryModal";
import { AuthGateModal } from "@/components/AuthGateModal";
import { GameCard, type GameCardData } from "@/components/GameCard";
import { RadarChart } from "@/components/RadarChart";
import { ReviewCard, type ReviewCardData } from "@/components/ReviewCard";
import { TierBadge } from "@/components/TierBadge";
import {
  LIBRARY_PLATFORMS,
  LIBRARY_STATUSES,
  TIER_ORDER,
  TIER_STYLES,
  type RadarScores,
  type Tier,
} from "@/lib/tiers";
import { playClick, playTierPop } from "@/lib/sound";
import { cn, formatRelativeTime } from "@/lib/utils";

interface StoreDeal {
  id: string;
  storeName: string;
  region: string;
  currency: string;
  regularPrice: number;
  salePrice: number;
  discountPct: number;
  dealUrl: string;
  fetchedAt: string;
}

interface GameDetailClientProps {
  game: {
    id: string;
    slug: string;
    title: string;
    description: string;
    coverUrl: string;
    accentColor: string;
    releaseDate: string | null;
    releaseYear: number | null;
    developer: string | null;
    publisher: string | null;
    officialUrl: string | null;
    status: string;
    esrbRating: string | null;
    genres: string[];
    platforms: string[];
    tags: string[];
    screenshots: string[];
  };
  communityTier: Tier | null;
  ratingCount: number;
  distribution: Record<Tier, number>;
  radar: RadarScores;
  statusCounts: {
    playing: number;
    completed: number;
    completed100: number;
    onHold: number;
    dropped: number;
  };
  verdict: { summary: string; priceNote: string | null };
  initialDeals: StoreDeal[];
  initialUserEntry: ExistingLibraryEntry | null;
  reviews: ReviewCardData[];
  relatedGames: GameCardData[];
}

export function GameDetailClient({
  game,
  communityTier,
  ratingCount,
  distribution,
  radar,
  statusCounts,
  verdict,
  initialDeals,
  initialUserEntry,
  reviews,
  relatedGames,
}: GameDetailClientProps) {
  const router = useRouter();
  const { status: authStatus } = useSession();

  const [userEntry, setUserEntry] = useState<ExistingLibraryEntry | null>(initialUserEntry);
  const [libraryModalOpen, setLibraryModalOpen] = useState(false);
  const [authGateText, setAuthGateText] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [coverLightbox, setCoverLightbox] = useState<string | null>(null);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [showAllTags, setShowAllTags] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [editSent, setEditSent] = useState(false);

  const [region, setRegion] = useState("US");
  const [deals, setDeals] = useState<StoreDeal[]>(initialDeals);
  const [loadingDeals, setLoadingDeals] = useState(false);

  const [reviewTab, setReviewTab] = useState<"recent" | "liked" | "trending">("recent");
  const [reviewLimit, setReviewLimit] = useState(5);

  // Write Review state
  const [revTier, setRevTier] = useState<Tier>((initialUserEntry?.tier as Tier) || "A");
  const [revStatus, setRevStatus] = useState<string>(initialUserEntry?.status || "Completed");
  const [revPlatform, setRevPlatform] = useState<string>(
    initialUserEntry?.platform && initialUserEntry.platform !== "Not set"
      ? initialUserEntry.platform
      : "PC"
  );
  const [revBody, setRevBody] = useState("");
  const [revSpoilers, setRevSpoilers] = useState(false);
  const [revScores, setRevScores] = useState({
    story: initialUserEntry?.storyScore ?? 8,
    gameplay: initialUserEntry?.gameplayScore ?? 8,
    graphics: initialUserEntry?.graphicsScore ?? 8,
    sound: initialUserEntry?.soundScore ?? 8,
    performance: initialUserEntry?.performanceScore ?? 8,
  });
  const [revError, setRevError] = useState<string | null>(null);
  const [revSaving, setRevSaving] = useState(false);

  const handleQuickStatus = async (nextStatus: string) => {
    if (authStatus !== "authenticated") {
      setAuthGateText("track games in your library!");
      return;
    }
    playClick();
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gameId: game.id,
        status: nextStatus,
        platform: userEntry?.platform || "Not set",
        ownership: userEntry?.ownership || "Not set",
        tier: userEntry?.tier || null,
        storyScore: userEntry?.storyScore ?? null,
        gameplayScore: userEntry?.gameplayScore ?? null,
        graphicsScore: userEntry?.graphicsScore ?? null,
        soundScore: userEntry?.soundScore ?? null,
        performanceScore: userEntry?.performanceScore ?? null,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setUserEntry(data.entry);
      router.refresh();
    }
  };

  const handleRegionChange = async (nextRegion: string) => {
    setRegion(nextRegion);
    setLoadingDeals(true);
    try {
      const res = await fetch(
        `/api/deals?gameId=${encodeURIComponent(game.id)}&region=${encodeURIComponent(nextRegion)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { deals: StoreDeal[] };
        setDeals(data.deals);
      }
    } finally {
      setLoadingDeals(false);
    }
  };

  const handleWriteReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevError(null);
    setRevSaving(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gameId: game.id,
          tier: revTier,
          status: revStatus,
          platform: revPlatform,
          storyScore: revScores.story,
          gameplayScore: revScores.gameplay,
          graphicsScore: revScores.graphics,
          soundScore: revScores.sound,
          performanceScore: revScores.performance,
          body: revBody,
          hasSpoilers: revSpoilers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevError(data.error || "Could not submit review.");
        return;
      }
      setReviewModalOpen(false);
      setRevBody("");
      router.refresh();
    } finally {
      setRevSaving(false);
    }
  };

  const handleEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/game-edits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameId: game.id, notes: editNotes }),
    });
    if (res.ok) {
      setEditSent(true);
    }
  };

  const sortedReviews = [...reviews].sort((a, b) => {
    if (reviewTab === "liked") return b.likeCount - a.likeCount;
    if (reviewTab === "trending") {
      return b.likeCount + b.commentCount * 2 - (a.likeCount + a.commentCount * 2);
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const lowestDeal = deals[0] ?? null;
  const maxDist = Math.max(1, ...Object.values(distribution));
  const visibleTags = showAllTags ? game.tags : game.tags.slice(0, 8);
  const formattedRelease = game.releaseDate
    ? new Date(game.releaseDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "TBA";

  return (
    <div>
      {/* Dynamic Cover-Tinted Hero Backdrop */}
      <div
        className="border-b border-border"
        style={{
          background: `radial-gradient(ellipse at 25% 0%, ${game.accentColor}30 0%, #080c10 55%, #050608 100%)`,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
          <Link
            href="/games"
            className="inline-flex items-center gap-1 text-xs font-heading text-text-secondary hover:text-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to games</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-6 items-start">
            <button
              type="button"
              onClick={() => setCoverLightbox(game.coverUrl)}
              aria-label={`View the cover art for ${game.title}`}
              className="group relative aspect-video w-full rounded-md overflow-hidden border border-border-light hover:border-primary transition-colors cursor-pointer"
            >
              <img
                src={game.coverUrl}
                alt={game.title}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
              />
            </button>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="font-heading text-xs text-primary tracking-wider uppercase">
                  {[game.genres[0], game.releaseYear, game.status].filter(Boolean).join(" · ")}
                </p>
                <h1 className="font-heading text-2xl sm:text-4xl text-text-primary tracking-wide uppercase">
                  {game.title}
                </h1>
                <p className="text-xs sm:text-sm text-text-secondary">
                  {[game.developer, formattedRelease, game.platforms.slice(0, 4).join(", ")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <TierBadge tier={communityTier} size="md" />
                <div className="text-xs text-text-secondary">
                  {communityTier ? (
                    <span>
                      <strong className="text-text-primary">Community tier {communityTier}</strong>{" "}
                      from {ratingCount} {ratingCount === 1 ? "rating" : "ratings"}
                    </span>
                  ) : (
                    <span>No community ratings yet</span>
                  )}
                  <span className="text-text-tertiary">
                    {" "}
                    · {statusCounts.playing} playing · {statusCounts.completed} completed ·{" "}
                    {statusCounts.completed100} 100% completed
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 relative">
                <button
                  type="button"
                  onClick={() => setLibraryModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {userEntry
                      ? `IN LIBRARY (${userEntry.tier || userEntry.status})`
                      : "ADD TO LIBRARY"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (authStatus !== "authenticated") {
                      setAuthGateText("write reviews and share your take on this game!");
                      return;
                    }
                    setReviewModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-sm border border-primary/60 text-primary font-heading text-xs hover:bg-primary/10 transition-colors cursor-pointer"
                >
                  WRITE REVIEW
                </button>

                <div className="relative">
                  <button
                    type="button"
                    aria-label="More actions"
                    onClick={() => setMoreMenuOpen((v) => !v)}
                    className="p-2.5 rounded-sm border border-primary/50 text-primary hover:bg-primary/10 cursor-pointer"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {moreMenuOpen && (
                    <div className="absolute right-0 mt-1 w-40 rounded-sm border border-border-light bg-surface shadow-xl z-20 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          setEditSent(false);
                          setEditModalOpen(true);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-text-secondary hover:bg-surface-light hover:text-text-primary cursor-pointer"
                      >
                        Request edit
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 7-Pill Quick Status Strip */}
              <div className="space-y-1.5 pt-1">
                <p className="font-heading text-[11px] text-text-tertiary tracking-wider">
                  TRACK THIS GAME
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {LIBRARY_STATUSES.map((st) => {
                    const active = userEntry?.status === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleQuickStatus(st)}
                        className={cn(
                          "px-2.5 py-1 rounded-xs text-xs border transition-colors cursor-pointer",
                          active
                            ? "bg-primary/20 border-primary text-primary font-semibold"
                            : "bg-surface border-border text-text-secondary hover:border-border-light hover:text-text-primary"
                        )}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          {/* 1. BLIPFIST VERDICT */}
          <section className="rounded-md border border-border bg-surface p-5 space-y-2">
            <h2 className="font-heading text-xs text-primary tracking-wider">BLIPFIST VERDICT</h2>
            <p className="text-sm text-text-secondary leading-relaxed">{verdict.summary}</p>
            {verdict.priceNote && (
              <p className="text-xs text-success font-medium">{verdict.priceNote}</p>
            )}
          </section>

          {/* 2. ABOUT */}
          <section className="rounded-md border border-border bg-surface p-5 space-y-2.5">
            <h2 className="font-heading text-xs text-text-secondary tracking-wider">ABOUT</h2>
            <p
              className={cn(
                "text-sm text-text-secondary leading-relaxed",
                !aboutExpanded && "line-clamp-3"
              )}
            >
              {game.description}
            </p>
            {game.description.length > 160 && (
              <button
                type="button"
                onClick={() => setAboutExpanded((v) => !v)}
                className="text-xs font-heading text-primary hover:text-primary-light cursor-pointer"
              >
                {aboutExpanded ? "Show less" : "Read more"}
              </button>
            )}
          </section>

          {/* 3. WHERE TO BUY */}
          <section className="rounded-md border border-border bg-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-heading text-xs text-text-secondary tracking-wider">
                WHERE TO BUY
              </h2>
              <select
                aria-label="Pricing region"
                value={region}
                onChange={(e) => handleRegionChange(e.target.value)}
                className="rounded-sm border border-border bg-surface-dark px-2.5 py-1 text-xs text-text-primary focus:border-primary focus:outline-none"
              >
                <option value="US">US · United States (USD)</option>
                <option value="EU">EU · Europe (EUR)</option>
                <option value="UK">UK · United Kingdom (GBP)</option>
                <option value="CA">CA · Canada (CAD)</option>
              </select>
            </div>

            {loadingDeals ? (
              <p className="text-xs text-text-tertiary">Checking live PC store listings...</p>
            ) : lowestDeal ? (
              <>
                <div className="rounded-sm border border-divider bg-surface-dark p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-text-tertiary uppercase">Lowest Price</p>
                    <div className="flex items-baseline gap-2 mt-0.5">
                      <span className="text-lg font-bold text-success">
                        {lowestDeal.salePrice.toFixed(2)} {lowestDeal.currency}
                      </span>
                      {lowestDeal.discountPct > 0 && (
                        <>
                          <span className="text-xs text-text-tertiary line-through">
                            {lowestDeal.regularPrice.toFixed(2)} {lowestDeal.currency}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-xs bg-success/20 text-success text-[11px] font-bold">
                            -{lowestDeal.discountPct}%
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-text-tertiary">
                    <p>{deals.length} store listings</p>
                    <p>Updated {formatRelativeTime(lowestDeal.fetchedAt)} ago</p>
                  </div>
                </div>

                <div className="divide-y divide-divider border border-divider rounded-sm">
                  {deals.map((deal) => (
                    <div
                      key={deal.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-surface-dark/60"
                    >
                      <span className="text-sm font-medium text-text-primary">
                        {deal.storeName}
                      </span>
                      <div className="flex items-center gap-3">
                        {deal.discountPct > 0 && (
                          <span className="text-xs text-success font-semibold">
                            -{deal.discountPct}%
                          </span>
                        )}
                        <span className="text-sm font-bold text-text-primary">
                          {deal.salePrice.toFixed(2)} {deal.currency}
                        </span>
                        <a
                          href={deal.dealUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xs bg-primary text-bg-dark font-heading text-[11px] font-bold hover:bg-primary-light"
                        >
                          <span>View Deal</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-text-tertiary">
                  Prices cached from authorized digital storefronts.{" "}
                  <Link href="/terms#affiliate-disclosure" className="text-primary hover:underline">
                    Affiliate disclosure
                  </Link>
                </p>
              </>
            ) : (
              <p className="text-xs text-text-tertiary">
                No active PC storefront deals cached for this title yet.
              </p>
            )}
          </section>

          {/* 4. MEDIA */}
          {game.screenshots.length > 0 && (
            <section className="rounded-md border border-border bg-surface p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-xs text-text-secondary tracking-wider">MEDIA</h2>
                <span className="inline-flex items-center gap-1 text-xs text-text-tertiary">
                  <ImageIcon className="w-3.5 h-3.5" />
                  {game.screenshots.length} screenshots
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {game.screenshots.map((src, i) => (
                  <button
                    key={`${src}-${i}`}
                    type="button"
                    onClick={() => setCoverLightbox(src)}
                    className="aspect-video rounded-xs overflow-hidden border border-border hover:border-primary cursor-pointer"
                  >
                    <img
                      src={src}
                      alt={`${game.title} screenshot ${i + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 5. COMMUNITY (Radar + Tier Distribution) */}
          <section className="rounded-md border border-border bg-surface p-5 space-y-4">
            <h2 className="font-heading text-xs text-text-secondary tracking-wider">COMMUNITY</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <RadarChart scores={radar} size="lg" />

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <TierBadge tier={communityTier} size="lg" />
                  <div>
                    <p className="font-heading text-sm text-text-primary">
                      {communityTier ? `Community tier ${communityTier}` : "Unrated"}
                    </p>
                    <p className="text-xs text-text-tertiary">
                      from {ratingCount} {ratingCount === 1 ? "rating" : "ratings"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {TIER_ORDER.map((t) => {
                    const count = distribution[t];
                    const widthPct = Math.round((count / maxDist) * 100);
                    const style = TIER_STYLES[t];
                    return (
                      <div key={t} className="flex items-center gap-2.5 text-xs">
                        <span
                          style={{ backgroundColor: style.bg, color: style.text }}
                          className="w-5 h-5 rounded-xs font-pixel text-[10px] inline-flex items-center justify-center shrink-0"
                        >
                          {t}
                        </span>
                        <div className="flex-1 h-2.5 rounded-xs bg-surface-dark overflow-hidden border border-divider">
                          <div
                            style={{
                              width: `${count > 0 ? Math.max(6, widthPct) : 0}%`,
                              backgroundColor: style.bg,
                            }}
                            className="h-full transition-all"
                          />
                        </div>
                        <span className="w-7 text-right text-text-secondary font-mono">
                          {count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <p className="text-xs text-text-tertiary pt-1">
                  {statusCounts.playing} playing · {statusCounts.completed} completed ·{" "}
                  {statusCounts.completed100} 100% completed · {statusCounts.onHold} on hold ·{" "}
                  {statusCounts.dropped} dropped
                </p>
              </div>
            </div>
          </section>

          {/* 6. REVIEWS */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-heading text-sm text-text-primary tracking-wider">REVIEWS</h2>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "recent", label: "Recent" },
                  { id: "liked", label: "Most liked" },
                  { id: "trending", label: "Trending" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setReviewTab(tab.id as "recent" | "liked" | "trending")}
                    className={cn(
                      "px-2.5 py-1 rounded-xs text-xs font-heading cursor-pointer",
                      reviewTab === tab.id
                        ? "bg-primary text-bg-dark font-bold"
                        : "bg-surface border border-border text-text-secondary"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {sortedReviews.length > 0 ? (
              <div className="space-y-3">
                {sortedReviews.slice(0, reviewLimit).map((r) => (
                  <ReviewCard key={r.id} review={r} />
                ))}
                {sortedReviews.length > reviewLimit && (
                  <button
                    type="button"
                    onClick={() => setReviewLimit((n) => n + 5)}
                    className="w-full py-2.5 rounded-sm border border-border bg-surface text-xs font-heading text-primary hover:border-primary cursor-pointer"
                  >
                    LOAD MORE REVIEWS
                  </button>
                )}
              </div>
            ) : (
              <div className="rounded-md border border-border bg-surface p-6 text-center text-xs text-text-tertiary">
                No reviews written for {game.title} yet.
              </div>
            )}
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6">
          <section className="rounded-md border border-border bg-surface p-5 space-y-3">
            <h2 className="font-heading text-xs text-text-secondary tracking-wider">DETAILS</h2>
            <dl className="space-y-2.5 text-xs">
              {game.developer && (
                <div>
                  <dt className="text-text-tertiary">Developer</dt>
                  <dd className="text-text-primary font-medium">{game.developer}</dd>
                </div>
              )}
              {game.publisher && (
                <div>
                  <dt className="text-text-tertiary">Publisher</dt>
                  <dd className="text-text-primary font-medium">{game.publisher}</dd>
                </div>
              )}
              <div>
                <dt className="text-text-tertiary">Released</dt>
                <dd className="text-text-primary font-medium">{formattedRelease}</dd>
              </div>
              <div>
                <dt className="text-text-tertiary">Platforms</dt>
                <dd className="text-text-primary font-medium">{game.platforms.join(", ")}</dd>
              </div>
              <div>
                <dt className="text-text-tertiary">Genres</dt>
                <dd className="text-text-primary font-medium">{game.genres.join(", ")}</dd>
              </div>
              {game.esrbRating && (
                <div>
                  <dt className="text-text-tertiary">Age rating</dt>
                  <dd className="text-text-primary font-medium">ESRB {game.esrbRating}</dd>
                </div>
              )}
              {game.officialUrl && (
                <div>
                  <dt className="text-text-tertiary">Links</dt>
                  <dd>
                    <a
                      href={game.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>Official website</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </section>

          {game.tags.length > 0 && (
            <section className="rounded-md border border-border bg-surface p-5 space-y-3">
              <h2 className="font-heading text-xs text-text-secondary tracking-wider">TAGS</h2>
              <div className="flex flex-wrap gap-1.5">
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 rounded-xs bg-surface-dark border border-border text-xs text-text-secondary"
                  >
                    {tag}
                  </span>
                ))}
                {!showAllTags && game.tags.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllTags(true)}
                    className="px-2 py-1 rounded-xs bg-surface-light text-xs text-primary cursor-pointer"
                  >
                    +{game.tags.length - 8} more
                  </button>
                )}
              </div>
            </section>
          )}

          {relatedGames.length > 0 && (
            <section className="rounded-md border border-border bg-surface p-5 space-y-3">
              <h2 className="font-heading text-xs text-text-secondary tracking-wider">
                MORE LIKE THIS
              </h2>
              <div className="space-y-3">
                {relatedGames.map((rel) => (
                  <GameCard key={rel.slug} game={rel} />
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {/* Add to Library Modal */}
      <AddToLibraryModal
        open={libraryModalOpen}
        onClose={() => setLibraryModalOpen(false)}
        gameId={game.id}
        gameTitle={game.title}
        initialEntry={userEntry}
        onSaved={(entry) => setUserEntry(entry)}
      />

      {/* Write Review Modal */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
          onClick={() => setReviewModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-md border border-border-light bg-surface p-6 space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm text-primary tracking-wider">
                REVIEW {game.title.toUpperCase()}
              </h3>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleWriteReviewSubmit} className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {TIER_ORDER.map((t) => {
                  const style = TIER_STYLES[t];
                  const active = revTier === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setRevTier(t);
                        playTierPop(t);
                      }}
                      style={
                        active
                          ? { backgroundColor: style.bg, color: style.text, borderColor: style.border }
                          : undefined
                      }
                      className={cn(
                        "w-9 h-8 rounded-sm font-pixel text-xs border cursor-pointer",
                        !active && "border-border bg-surface-dark text-text-secondary"
                      )}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-text-tertiary">Status</span>
                  <select
                    value={revStatus}
                    onChange={(e) => setRevStatus(e.target.value)}
                    className="w-full rounded-sm border border-border bg-surface-dark px-2.5 py-2 text-text-primary"
                  >
                    {LIBRARY_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-text-tertiary">Platform</span>
                  <select
                    value={revPlatform}
                    onChange={(e) => setRevPlatform(e.target.value)}
                    className="w-full rounded-sm border border-border bg-surface-dark px-2.5 py-2 text-text-primary"
                  >
                    {LIBRARY_PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                {(["story", "gameplay", "graphics", "sound", "performance"] as const).map((k) => (
                  <label key={k} className="space-y-1">
                    <div className="flex justify-between">
                      <span className="capitalize text-text-secondary">{k}</span>
                      <span className="text-primary font-mono font-bold">{revScores[k]}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      value={revScores[k]}
                      onChange={(e) =>
                        setRevScores((prev) => ({ ...prev, [k]: Number(e.target.value) }))
                      }
                      className="w-full accent-primary"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1 text-xs">
                <span className="text-text-secondary">Your review</span>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={revBody}
                  onChange={(e) => setRevBody(e.target.value)}
                  placeholder="Share what stood out in the story, gameplay, visuals, sound, and performance..."
                  className="w-full rounded-sm border border-border bg-surface-dark p-3 text-sm text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={revSpoilers}
                  onChange={(e) => setRevSpoilers(e.target.checked)}
                  className="accent-warning"
                />
                <span>Mark this review as containing spoilers</span>
              </label>

              {revError && <p className="text-xs text-error">{revError}</p>}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 rounded-sm border border-border text-xs font-heading text-text-secondary"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={revSaving}
                  className="px-5 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
                >
                  {revSaving ? "PUBLISHING..." : "POST REVIEW"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Edit Modal */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setEditModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-border-light bg-surface p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-heading text-sm text-primary">REQUEST GAME EDIT</h3>
            {editSent ? (
              <div className="space-y-3">
                <p className="text-xs text-success">Edit suggestion submitted for review.</p>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-sm bg-primary text-bg-dark text-xs font-heading font-bold"
                >
                  CLOSE
                </button>
              </div>
            ) : (
              <form onSubmit={handleEditRequest} className="space-y-3">
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Describe inaccurate dates, platforms, developer info..."
                  className="w-full rounded-sm border border-border bg-surface-dark p-3 text-sm text-text-primary"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(false)}
                    className="px-4 py-2 rounded-sm border border-border text-xs font-heading"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-sm bg-primary text-bg-dark text-xs font-heading font-bold"
                  >
                    SUBMIT
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Cover / Screenshot Lightbox */}
      {coverLightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setCoverLightbox(null)}
        >
          <img
            src={coverLightbox}
            alt={game.title}
            className="max-w-4xl w-full aspect-video rounded-md border border-border-light object-cover"
          />
        </div>
      )}

      <AuthGateModal
        open={Boolean(authGateText)}
        onClose={() => setAuthGateText(null)}
        actionText={authGateText ?? undefined}
      />
    </div>
  );
}
