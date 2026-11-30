"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Check, ChevronRight, Heart, MessageSquare, Share2 } from "lucide-react";
import { AuthGateModal } from "@/components/AuthGateModal";
import { RadarChart } from "@/components/RadarChart";
import { MiniRadarIcon, TierBadge } from "@/components/TierBadge";
import { TIER_STYLES, type RadarScores, type Tier } from "@/lib/tiers";
import { formatRelativeTime } from "@/lib/utils";
import { playLike } from "@/lib/sound";

interface ReviewCommentNode {
  id: string;
  body: string;
  createdAt: string;
  user: { handle: string; name: string | null; image: string | null };
  replies: ReviewCommentNode[];
}

interface ReviewDetailClientProps {
  review: {
    id: string;
    tier: string;
    status: string;
    platform: string;
    body: string;
    hasSpoilers: boolean;
    createdAt: string;
    user: { handle: string; name: string | null; image: string | null };
    game: {
      slug: string;
      title: string;
      coverUrl: string;
      releaseYear: number | null;
      genres: string[];
    };
    radar: RadarScores;
  };
  initialLikeCount: number;
  initialLiked: boolean;
  comments: ReviewCommentNode[];
}

export function ReviewDetailClient({
  review,
  initialLikeCount,
  initialLiked,
  comments,
}: ReviewDetailClientProps) {
  const router = useRouter();
  const { status } = useSession();
  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [copied, setCopied] = useState(false);
  const [gateText, setGateText] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [posting, setPosting] = useState(false);

  const tierColor = TIER_STYLES[(review.tier as Tier) || "A"]?.bg ?? "#00d2be";
  const authorDisplay = (review.user.name || review.user.handle).toUpperCase();

  const toggleLike = async () => {
    if (status !== "authenticated") {
      setGateText("like reviews!");
      return;
    }
    playLike();
    const res = await fetch(`/api/reviews/${review.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
      setLikeCount(data.count);
    }
  };

  const handleShare = async () => {
    await navigator.clipboard?.writeText(window.location.href).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const submitComment = async (body: string, parentId: string | null) => {
    if (status !== "authenticated") {
      setGateText("comment on reviews!");
      return;
    }
    if (!body.trim()) return;
    setPosting(true);
    try {
      const res = await fetch(`/api/reviews/${review.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, parentId }),
      });
      if (res.ok) {
        setCommentBody("");
        setReplyBody("");
        setReplyId(null);
        router.refresh();
      }
    } finally {
      setPosting(false);
    }
  };

  const totalComments =
    comments.length + comments.reduce((acc, c) => acc + c.replies.length, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="rounded-md border border-border bg-surface p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Link href={`/profile/${review.user.handle}`}>
              <img
                src={review.user.image || "/avatars/cat-violet.svg"}
                alt={review.user.name || review.user.handle}
                className="w-11 h-11 rounded-xs border border-border"
              />
            </Link>
            <div>
              <h1 className="font-heading text-lg sm:text-xl text-text-primary">
                <Link href={`/profile/${review.user.handle}`} className="hover:text-primary">
                  {review.user.name || review.user.handle}
                </Link>{" "}
                reviewed{" "}
                <Link href={`/games/${review.game.slug}`} className="text-primary hover:underline">
                  {review.game.title}
                </Link>
              </h1>
              <p className="text-xs text-text-tertiary mt-1">
                {review.status} · {review.platform} · {formatRelativeTime(review.createdAt)} ago
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <TierBadge tier={review.tier} size="md" />
            <MiniRadarIcon color={tierColor} className="w-5 h-5" />
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm border border-border bg-surface-dark text-xs font-heading text-text-secondary hover:text-primary cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? "COPIED" : "SHARE"}</span>
            </button>
          </div>
        </div>

        <div className="text-sm sm:text-base text-text-secondary leading-relaxed whitespace-pre-line">
          {review.body}
        </div>

        <div className="flex items-center gap-5 pt-3 border-t border-divider text-xs text-text-tertiary">
          <button
            type="button"
            onClick={toggleLike}
            className={`inline-flex items-center gap-1.5 cursor-pointer ${
              liked ? "text-error" : "hover:text-text-primary"
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
            <span>{likeCount}</span>
          </button>
          <a
            href="#comments"
            className="inline-flex items-center gap-1.5 hover:text-text-primary"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{totalComments}</span>
          </a>
        </div>
      </div>

      {/* Linked Compact Game Card + Reviewer's Radar Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
        <Link
          href={`/games/${review.game.slug}`}
          className="rounded-md border border-border bg-surface p-4 flex items-center gap-3.5 hover:border-primary/70 transition-colors"
        >
          <img
            src={review.game.coverUrl}
            alt={review.game.title}
            className="w-28 aspect-video rounded-xs object-cover border border-divider shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm text-text-primary truncate">{review.game.title}</p>
            <p className="text-xs text-text-tertiary mt-1">
              {[review.game.releaseYear, review.game.genres[0]].filter(Boolean).join(" · ")}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-text-tertiary shrink-0" />
        </Link>

        <div className="rounded-md border border-border bg-surface p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xs text-text-secondary tracking-wider">
              {authorDisplay}&apos;S RADAR
            </h2>
            <span className="text-xs font-heading" style={{ color: tierColor }}>
              Tier {review.tier}
            </span>
          </div>
          <RadarChart scores={review.radar} accentColor={tierColor} size="md" />
        </div>
      </div>

      {/* Comments */}
      <section id="comments" className="space-y-4 pt-2 border-t border-divider">
        <h2 className="font-heading text-sm text-text-primary tracking-wider">
          COMMENTS ({totalComments})
        </h2>

        {status === "authenticated" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitComment(commentBody, null);
            }}
            className="space-y-2"
          >
            <textarea
              required
              rows={3}
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Write a comment on this review..."
              className="w-full rounded-sm border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold cursor-pointer"
            >
              POST COMMENT
            </button>
          </form>
        ) : (
          <div className="rounded-md border border-border bg-surface p-4 flex items-center justify-between">
            <span className="text-xs text-text-secondary">
              Sign in to join the conversation.
            </span>
            <Link
              href={`/login?next=${encodeURIComponent(`/reviews/${review.id}#comments`)}`}
              className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
            >
              LOGIN
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {comments.map((c) => (
            <div
              key={c.id}
              id={`comment-${c.id}`}
              className="rounded-md border border-border bg-surface p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <Link
                  href={`/profile/${c.user.handle}`}
                  className="flex items-center gap-2 font-bold text-text-primary hover:text-primary"
                >
                  <img
                    src={c.user.image || "/avatars/cat-teal.svg"}
                    alt={c.user.name || c.user.handle}
                    className="w-5 h-5 rounded-xs"
                  />
                  <span>{c.user.name || c.user.handle}</span>
                </Link>
                <span className="text-text-tertiary">{formatRelativeTime(c.createdAt)}</span>
              </div>
              <p className="text-sm text-text-secondary">{c.body}</p>
              <button
                type="button"
                onClick={() => {
                  if (status !== "authenticated") {
                    setGateText("reply to comments!");
                    return;
                  }
                  setReplyId(replyId === c.id ? null : c.id);
                }}
                className="text-xs text-text-tertiary hover:text-primary cursor-pointer"
              >
                Reply
              </button>

              {replyId === c.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submitComment(replyBody, c.id);
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input
                    required
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder="Write a reply..."
                    className="flex-1 rounded-sm border border-border bg-surface-dark px-3 py-1.5 text-xs text-text-primary"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-sm bg-primary text-bg-dark font-heading text-[11px] font-bold"
                  >
                    REPLY
                  </button>
                </form>
              )}

              {c.replies.length > 0 && (
                <div className="pl-4 border-l border-border-light space-y-2 pt-2">
                  {c.replies.map((rep) => (
                    <div key={rep.id} id={`comment-${rep.id}`} className="text-xs space-y-0.5">
                      <span className="font-bold text-text-primary">
                        {rep.user.name || rep.user.handle}
                      </span>{" "}
                      <span className="text-text-tertiary">{formatRelativeTime(rep.createdAt)}</span>
                      <p className="text-sm text-text-secondary">{rep.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <AuthGateModal
        open={Boolean(gateText)}
        onClose={() => setGateText(null)}
        actionText={gateText ?? undefined}
      />
    </div>
  );
}
