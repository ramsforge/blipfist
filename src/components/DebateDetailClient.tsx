"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Check, Share2 } from "lucide-react";
import { DebateVoteButtons } from "@/components/DebateVoteButtons";
import { TierBadge } from "@/components/TierBadge";
import { TIER_ORDER, TIER_STYLES, type Tier } from "@/lib/tiers";

interface DebateGameRow {
  id: string;
  slug: string;
  title: string;
  coverUrl: string;
  authorTakeTier: string;
  userVoteTier: string | null;
}

interface DebateDetailClientProps {
  debate: {
    slug: string;
    title: string;
    subtitle: string | null;
  };
  initialVoterCount: number;
  games: DebateGameRow[];
  comments: Array<{
    id: string;
    body: string;
    user: { handle: string; name: string | null; image: string | null };
  }>;
}

export function DebateDetailClient({
  debate,
  initialVoterCount,
  games,
  comments,
}: DebateDetailClientProps) {
  const router = useRouter();
  const { status } = useSession();
  const [voterCount, setVoterCount] = useState(initialVoterCount);
  const [copied, setCopied] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [posting, setPosting] = useState(false);

  const groupedByTake: Record<Tier, DebateGameRow[]> = {
    S: [],
    A: [],
    B: [],
    C: [],
    D: [],
    F: [],
  };

  for (const g of games) {
    const t = (g.authorTakeTier as Tier) in groupedByTake ? (g.authorTakeTier as Tier) : "A";
    groupedByTake[t].push(g);
  }

  const handleShare = async () => {
    await navigator.clipboard?.writeText(window.location.href).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/debates/${encodeURIComponent(debate.slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody }),
      });
      if (res.ok) {
        setCommentBody("");
        router.refresh();
      }
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <span className="font-pixel text-[10px] text-primary tracking-wider">
            TODAY&apos;S DEBATE
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
            {debate.title}
          </h1>
          <p className="text-xs text-text-secondary">
            {voterCount} {voterCount === 1 ? "person voted" : "people voted"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-border bg-surface text-xs font-heading text-text-secondary hover:text-primary cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copied ? "COPIED" : "SHARE"}</span>
        </button>
      </div>

      {/* MY TAKE Tier Board */}
      <section className="space-y-3">
        <h2 className="font-heading text-xs text-text-secondary tracking-wider">MY TAKE</h2>
        <div className="rounded-md border border-border overflow-hidden divide-y divide-border bg-surface">
          {TIER_ORDER.filter((t) => groupedByTake[t].length > 0).map((tier) => {
            const style = TIER_STYLES[tier];
            return (
              <div key={tier} className="grid grid-cols-[64px_1fr] min-h-[88px]">
                <div
                  style={{ backgroundColor: style.bg, color: style.text }}
                  className="flex items-center justify-center font-pixel text-lg font-bold"
                >
                  {tier}
                </div>
                <div className="p-3 bg-surface-dark/60 flex flex-wrap gap-3 items-center">
                  {groupedByTake[tier].map((g) => (
                    <Link
                      key={g.id}
                      href={`/games/${g.slug}`}
                      className="w-36 rounded-sm border border-border bg-surface overflow-hidden hover:border-primary"
                    >
                      <img
                        src={g.coverUrl}
                        alt={g.title}
                        className="w-full aspect-video object-cover"
                      />
                      <div className="px-2 py-1.5">
                        <p className="text-[11px] font-bold text-text-primary truncate">
                          {g.title}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* WHERE WOULD YOU PUT IT? */}
      <section className="space-y-3">
        <h2 className="font-heading text-xs text-text-secondary tracking-wider">
          WHERE WOULD YOU PUT IT?
        </h2>
        <div className="space-y-2.5">
          {games.map((g) => (
            <div
              key={g.id}
              className="rounded-md border border-border bg-surface p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Link
                  href={`/games/${g.slug}`}
                  className="w-24 aspect-video rounded-xs overflow-hidden border border-divider shrink-0"
                >
                  <img src={g.coverUrl} alt={g.title} className="w-full h-full object-cover" />
                </Link>
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-text-primary truncate">{g.title}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-text-tertiary mt-1">
                    <span>My take:</span>
                    <TierBadge tier={g.authorTakeTier} size="xs" />
                  </div>
                </div>
              </div>

              <DebateVoteButtons
                debateSlug={debate.slug}
                gameId={g.id}
                initialUserTier={g.userVoteTier}
                onVoted={(_tier, nextCount) => setVoterCount(nextCount)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* TAKES FROM THE COMMENTS */}
      <section className="space-y-3 pt-2 border-t border-divider">
        <h2 className="font-heading text-xs text-text-secondary tracking-wider">
          TAKES FROM THE COMMENTS
        </h2>

        <div className="space-y-2.5">
          {comments.map((c) => (
            <blockquote
              key={c.id}
              className="rounded-md border-l-4 border-primary bg-surface p-4 text-sm text-text-secondary"
            >
              <p>&ldquo;{c.body}&rdquo;</p>
              <footer className="mt-1.5 text-xs text-text-tertiary">
                —{" "}
                <Link href={`/profile/${c.user.handle}`} className="text-primary hover:underline">
                  @{c.user.handle}
                </Link>
              </footer>
            </blockquote>
          ))}
        </div>

        {status === "authenticated" ? (
          <form onSubmit={handleComment} className="flex gap-2 pt-2">
            <input
              required
              minLength={2}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Drop your take on this series..."
              className="flex-1 rounded-sm border border-border bg-surface px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold cursor-pointer"
            >
              {posting ? "POSTING..." : "POST TAKE"}
            </button>
          </form>
        ) : (
          <p className="text-xs text-text-tertiary">
            <Link href={`/login?next=/d/${debate.slug}`} className="text-primary hover:underline">
              Log in
            </Link>{" "}
            to vote and share your take in the comments.
          </p>
        )}
      </section>
    </div>
  );
}
