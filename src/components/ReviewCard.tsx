"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Eye, Heart, MessageSquare } from "lucide-react";
import { MiniRadarIcon, TierBadge } from "@/components/TierBadge";
import { AuthGateModal } from "@/components/AuthGateModal";
import { formatRelativeTime } from "@/lib/utils";
import { playLike } from "@/lib/sound";

export interface ReviewCardData {
  id: string;
  tier: string;
  status: string;
  platform: string;
  body: string;
  hasSpoilers: boolean;
  createdAt: Date | string;
  user: {
    handle: string;
    name: string | null;
    image: string | null;
  };
  game: {
    slug: string;
    title: string;
    coverUrl: string;
  };
  likeCount: number;
  commentCount: number;
  likedByMe?: boolean;
}

export function ReviewCard({ review }: { review: ReviewCardData }) {
  const { status: authStatus } = useSession();
  const [liked, setLiked] = useState(Boolean(review.likedByMe));
  const [likeCount, setLikeCount] = useState(review.likeCount);
  const [revealed, setRevealed] = useState(!review.hasSpoilers);
  const [gateOpen, setGateOpen] = useState(false);

  const toggleLike = async () => {
    if (authStatus !== "authenticated") {
      setGateOpen(true);
      return;
    }

    playLike();
    const res = await fetch(`/api/reviews/${review.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { liked: boolean; count: number };
      setLiked(data.liked);
      setLikeCount(data.count);
    }
  };

  return (
    <>
      <article className="rounded-md border border-border bg-surface p-4 space-y-3">
        <div className="flex items-start gap-3">
          <Link href={`/games/${review.game.slug}`} className="w-24 aspect-video rounded-xs overflow-hidden shrink-0 border border-border">
            <img
              src={review.game.coverUrl}
              alt={review.game.title}
              className="w-full h-full object-cover"
            />
          </Link>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Link
                  href={`/profile/${review.user.handle}`}
                  className="flex items-center gap-1.5 hover:text-primary transition-colors min-w-0"
                >
                  <img
                    src={review.user.image || "/avatars/cat-violet.svg"}
                    alt={review.user.name || review.user.handle}
                    className="w-5 h-5 rounded-xs shrink-0"
                  />
                  <span className="font-bold text-sm text-text-primary truncate">
                    {review.user.name || review.user.handle}
                  </span>
                </Link>
                <span className="text-xs text-text-tertiary">reviewed</span>
                <Link
                  href={`/games/${review.game.slug}`}
                  className="font-bold text-sm text-primary hover:text-primary-light truncate"
                >
                  {review.game.title}
                </Link>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <TierBadge tier={review.tier} size="sm" />
                <MiniRadarIcon />
              </div>
            </div>

            <p className="text-xs text-text-tertiary mt-1">
              {review.status} · {review.platform} · {formatRelativeTime(review.createdAt)}
            </p>
          </div>
        </div>

        {revealed ? (
          <p className="text-sm text-text-secondary leading-relaxed line-clamp-3">
            {review.body}
          </p>
        ) : (
          <div className="rounded-sm border border-warning/30 bg-warning/5 px-3 py-2 flex items-center justify-between gap-2">
            <span className="text-xs text-warning">Contains spoilers</span>
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="inline-flex items-center gap-1 text-xs font-heading text-primary hover:text-primary-light"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>REVEAL</span>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between pt-1 text-xs text-text-tertiary">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={toggleLike}
              className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                liked ? "text-error" : "hover:text-text-primary"
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
              <span>{likeCount}</span>
            </button>
            <Link
              href={`/reviews/${review.id}#comments`}
              className="inline-flex items-center gap-1.5 hover:text-text-primary transition-colors"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{review.commentCount}</span>
            </Link>
          </div>

          <Link
            href={`/reviews/${review.id}`}
            className="font-heading text-xs text-primary hover:text-primary-light"
          >
            Read review →
          </Link>
        </div>
      </article>

      <AuthGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        actionText="like reviews and join discussions!"
      />
    </>
  );
}
