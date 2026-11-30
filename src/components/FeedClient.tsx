"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { AuthGateModal } from "@/components/AuthGateModal";
import { DebateVoteButtons } from "@/components/DebateVoteButtons";
import { ListCard, type ListCardData } from "@/components/ListCard";
import { ReviewCard, type ReviewCardData } from "@/components/ReviewCard";
import { TierBadge } from "@/components/TierBadge";
import { cn, formatRelativeTime } from "@/lib/utils";

type FeedActivity =
  | {
      kind: "review";
      id: string;
      createdAt: string;
      review: ReviewCardData;
    }
  | {
      kind: "list";
      id: string;
      createdAt: string;
      list: ListCardData;
    }
  | {
      kind: "ranking";
      id: string;
      createdAt: string;
      user: { id: string; handle: string; name: string | null; image: string | null };
      game: { slug: string; title: string; coverUrl: string };
      tier: string;
      status: string;
      platform: string;
    }
  | {
      kind: "comment";
      id: string;
      createdAt: string;
      user: { handle: string; name: string | null; image: string | null };
      body: string;
      reviewId: string;
      gameTitle: string;
    };

interface FeedClientProps {
  initialFilter: string;
  activities: FeedActivity[];
  debatePrompt: {
    slug: string;
    title: string;
    game: {
      id: string;
      slug: string;
      title: string;
      coverUrl: string;
      authorTakeTier: string;
      userVoteTier: string | null;
    } | null;
  } | null;
  trendingThisWeek: Array<{ slug: string; title: string; communityTier: string | null }>;
  playersToFollow: Array<{
    id: string;
    handle: string;
    name: string | null;
    image: string | null;
    reviewCount: number;
    gameCount: number;
    isFollowing: boolean;
  }>;
}

const FILTER_PILLS = [
  { id: "all", label: "All" },
  { id: "reviews", label: "Reviews" },
  { id: "lists", label: "Lists" },
  { id: "rankings", label: "Rankings" },
  { id: "comments", label: "Comments" },
];

export function FeedClient({
  initialFilter,
  activities,
  debatePrompt,
  trendingThisWeek,
  playersToFollow,
}: FeedClientProps) {
  const { status: authStatus } = useSession();
  const [filter, setFilter] = useState(initialFilter);
  const [players, setPlayers] = useState(playersToFollow);
  const [gateOpen, setGateOpen] = useState(false);

  const visible = activities.filter((a) => {
    if (filter === "reviews") return a.kind === "review";
    if (filter === "lists") return a.kind === "list";
    if (filter === "rankings") return a.kind === "ranking";
    if (filter === "comments") return a.kind === "comment";
    return true;
  });

  const toggleFollow = async (handle: string) => {
    if (authStatus !== "authenticated") {
      setGateOpen(true);
      return;
    }
    const res = await fetch(`/api/users/${encodeURIComponent(handle)}/follow`, {
      method: "POST",
    });
    if (res.ok) {
      const data = (await res.json()) as { following: boolean };
      setPlayers((prev) =>
        prev.map((p) => (p.handle === handle ? { ...p, isFollowing: data.following } : p))
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
          FOR YOU
        </h1>
        {authStatus !== "authenticated" && (
          <div className="rounded-md border border-primary/40 bg-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs sm:text-sm text-text-secondary">
              You&apos;re seeing everyone&apos;s activity. Sign in to follow players and shape this
              feed.
            </span>
            <Link
              href="/login?next=/feed"
              className="px-4 py-1.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
            >
              LOGIN
            </Link>
          </div>
        )}
      </div>

      {/* Type filter pills */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {FILTER_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={cn(
              "px-3 py-1.5 rounded-sm font-heading text-xs cursor-pointer transition-colors",
              filter === pill.id
                ? "bg-primary text-bg-dark font-bold"
                : "bg-surface border border-border text-text-secondary hover:text-text-primary"
            )}
          >
            {pill.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
        <div className="space-y-4">
          {/* Interactive Debate Prompt Card */}
          {debatePrompt?.game && (
            <div className="rounded-md border border-primary/50 bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <Link
                  href={`/d/${debatePrompt.slug}`}
                  className="font-heading text-primary hover:underline"
                >
                  Today&apos;s debate · {debatePrompt.title}
                </Link>
                <Link href={`/d/${debatePrompt.slug}`} className="text-text-tertiary hover:text-primary">
                  Open debate →
                </Link>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <Link
                  href={`/games/${debatePrompt.game.slug}`}
                  className="w-32 aspect-video rounded-xs overflow-hidden border border-border shrink-0"
                >
                  <img
                    src={debatePrompt.game.coverUrl}
                    alt={debatePrompt.game.title}
                    className="w-full h-full object-cover"
                  />
                </Link>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-text-primary">
                      Where would you put {debatePrompt.game.title}?
                    </span>
                    <span className="text-xs text-text-tertiary">My take:</span>
                    <TierBadge tier={debatePrompt.game.authorTakeTier} size="xs" />
                  </div>
                  <DebateVoteButtons
                    debateSlug={debatePrompt.slug}
                    gameId={debatePrompt.game.id}
                    initialUserTier={debatePrompt.game.userVoteTier}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Activity Stream */}
          {visible.map((item) => {
            if (item.kind === "review") {
              return <ReviewCard key={item.id} review={item.review} />;
            }
            if (item.kind === "list") {
              return <ListCard key={item.id} list={item.list} />;
            }
            if (item.kind === "ranking") {
              return (
                <div
                  key={item.id}
                  className="rounded-md border border-border bg-surface p-4 flex items-center gap-3.5"
                >
                  <Link
                    href={`/games/${item.game.slug}`}
                    className="w-24 aspect-video rounded-xs overflow-hidden border border-divider shrink-0"
                  >
                    <img
                      src={item.game.coverUrl}
                      alt={item.game.title}
                      className="w-full h-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-text-tertiary mb-0.5">Ranking</p>
                    <p className="text-sm text-text-secondary">
                      <Link
                        href={`/profile/${item.user.handle}`}
                        className="font-bold text-text-primary hover:text-primary"
                      >
                        {item.user.name || item.user.handle}
                      </Link>{" "}
                      ranked{" "}
                      <Link
                        href={`/games/${item.game.slug}`}
                        className="font-bold text-primary hover:underline"
                      >
                        {item.game.title}
                      </Link>
                    </p>
                    <p className="text-xs text-text-tertiary mt-1">
                      {item.status} · {item.platform} · {formatRelativeTime(item.createdAt)} ·{" "}
                      <Link href={`/library/${item.user.id}`} className="text-primary hover:underline">
                        View library
                      </Link>
                    </p>
                  </div>

                  <TierBadge tier={item.tier} size="md" />
                </div>
              );
            }
            return (
              <div
                key={item.id}
                className="rounded-md border border-border bg-surface p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs text-text-tertiary">
                  <span>
                    Comment ·{" "}
                    <Link
                      href={`/profile/${item.user.handle}`}
                      className="text-text-primary font-bold hover:text-primary"
                    >
                      {item.user.name || item.user.handle}
                    </Link>{" "}
                    on {item.gameTitle}
                  </span>
                  <span>{formatRelativeTime(item.createdAt)}</span>
                </div>
                <p className="text-sm text-text-secondary">&ldquo;{item.body}&rdquo;</p>
                <Link
                  href={`/reviews/${item.reviewId}#comments`}
                  className="inline-block text-xs font-heading text-primary hover:underline"
                >
                  View thread →
                </Link>
              </div>
            );
          })}
        </div>

        {/* Discover Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-20">
          <section className="rounded-md border border-border bg-surface p-4 space-y-3">
            <h2 className="font-heading text-xs text-primary tracking-wider">
              TRENDING THIS WEEK
            </h2>
            <ol className="space-y-2.5">
              {trendingThisWeek.map((g, idx) => (
                <li key={g.slug} className="flex items-center justify-between gap-2 text-xs">
                  <Link
                    href={`/games/${g.slug}`}
                    className="flex items-center gap-2.5 min-w-0 hover:text-primary"
                  >
                    <span className="font-pixel text-[10px] text-text-tertiary w-4">
                      {idx + 1}
                    </span>
                    <span className="font-medium text-text-primary truncate">{g.title}</span>
                  </Link>
                  <TierBadge tier={g.communityTier} size="xs" />
                </li>
              ))}
            </ol>
          </section>

          <section className="rounded-md border border-border bg-surface p-4 space-y-3">
            <h2 className="font-heading text-xs text-primary tracking-wider">
              PLAYERS TO FOLLOW
            </h2>
            <div className="space-y-3">
              {players.map((p) => (
                <div key={p.handle} className="flex items-center justify-between gap-2">
                  <Link
                    href={`/profile/${p.handle}`}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <img
                      src={p.image || "/avatars/cat-violet.svg"}
                      alt={p.name || p.handle}
                      className="w-8 h-8 rounded-xs shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-text-primary truncate">
                        {p.name || p.handle}
                      </p>
                      <p className="text-[11px] text-text-tertiary truncate">
                        {p.reviewCount} {p.reviewCount === 1 ? "review" : "reviews"} · {p.gameCount}{" "}
                        {p.gameCount === 1 ? "game" : "games"}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => toggleFollow(p.handle)}
                    className={cn(
                      "px-2.5 py-1 rounded-xs font-heading text-[10px] border shrink-0 cursor-pointer transition-colors",
                      p.isFollowing
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border-light bg-surface-dark text-text-primary hover:border-primary"
                    )}
                  >
                    {p.isFollowing ? "FOLLOWING" : "FOLLOW"}
                  </button>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <AuthGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        actionText="follow players and personalize your For You feed!"
      />
    </div>
  );
}
