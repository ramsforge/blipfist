"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { Check, ChevronLeft, Heart, MessageSquare, Share2 } from "lucide-react";
import { AuthGateModal } from "@/components/AuthGateModal";
import { GameCard } from "@/components/GameCard";
import { formatRelativeTime } from "@/lib/utils";
import { playLike } from "@/lib/sound";

interface CommentNode {
  id: string;
  body: string;
  createdAt: string;
  user: { handle: string; name: string | null; image: string | null };
  replies: CommentNode[];
}

interface ListDetailClientProps {
  list: {
    id: string;
    title: string;
    description: string;
    updatedAt: string;
    user: { handle: string; name: string | null; image: string | null };
    items: Array<{
      id: string;
      rank: number;
      note: string | null;
      game: {
        slug: string;
        title: string;
        coverUrl: string;
        releaseYear: number | null;
        genres: string[];
        communityTier: string | null;
      };
    }>;
  };
  initialLikeCount: number;
  initialLiked: boolean;
  comments: CommentNode[];
}

export function ListDetailClient({
  list,
  initialLikeCount,
  initialLiked,
  comments,
}: ListDetailClientProps) {
  const router = useRouter();
  const { status } = useSession();

  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [copied, setCopied] = useState(false);
  const [gateText, setGateText] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const toggleLike = async () => {
    if (status !== "authenticated") {
      setGateText("like curated lists!");
      return;
    }
    playLike();
    const res = await fetch(`/api/lists/${list.id}/like`, { method: "POST" });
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

  const postComment = async (body: string, parentId: string | null) => {
    if (status !== "authenticated") {
      setGateText("join the conversation on this list!");
      return;
    }
    if (!body.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/lists/${list.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, parentId }),
      });
      if (res.ok) {
        setCommentBody("");
        setReplyBody("");
        setReplyTargetId(null);
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const totalComments =
    comments.length + comments.reduce((acc, c) => acc + c.replies.length, 0);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-8">
      <div className="space-y-4">
        <Link
          href="/lists"
          className="inline-flex items-center gap-1 text-xs font-heading text-text-secondary hover:text-primary"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Lists</span>
        </Link>

        <div className="rounded-md border border-border bg-surface p-6 space-y-4">
          <h1 className="font-heading text-2xl sm:text-3xl text-text-primary">{list.title}</h1>
          {list.description && (
            <p className="text-sm text-text-secondary leading-relaxed">{list.description}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-divider">
            <div className="flex items-center gap-2.5 text-xs text-text-tertiary">
              <Link
                href={`/profile/${list.user.handle}`}
                className="flex items-center gap-2 text-text-primary hover:text-primary font-medium"
              >
                <img
                  src={list.user.image || "/avatars/cat-teal.svg"}
                  alt={list.user.name || list.user.handle}
                  className="w-6 h-6 rounded-xs"
                />
                <span>{list.user.name || list.user.handle}</span>
              </Link>
              <span>·</span>
              <span>
                {list.items.length} games · updated {formatRelativeTime(list.updatedAt)} ago
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLike}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border text-xs cursor-pointer ${
                  liked
                    ? "border-error/60 bg-error/10 text-error"
                    : "border-border bg-surface-dark text-text-secondary hover:text-text-primary"
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
                <span>{likeCount}</span>
              </button>

              <a
                href="#comments"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-border bg-surface-dark text-xs text-text-secondary hover:text-text-primary"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{totalComments}</span>
              </a>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-border bg-surface-dark text-xs font-heading text-text-secondary hover:text-primary cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copied ? "COPIED" : "SHARE"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Numbered Games Grid */}
      <section className="space-y-4">
        <h2 className="font-heading text-sm text-text-secondary tracking-wider">GAMES</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {list.items.map((item) => {
            const rankStr = String(item.rank).padStart(2, "0");
            const expanded = Boolean(expandedNotes[item.id]);
            const isLong = Boolean(item.note && item.note.length > 110);
            return (
              <div
                key={item.id}
                className="rounded-md border border-border bg-surface p-3 space-y-2.5"
              >
                <GameCard game={item.game} rankBadge={rankStr} />
                {item.note && (
                  <div className="px-1 space-y-1">
                    <p
                      className={`text-xs text-text-secondary leading-relaxed ${
                        !expanded ? "line-clamp-2" : ""
                      }`}
                    >
                      {item.note}
                    </p>
                    {isLong && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedNotes((prev) => ({ ...prev, [item.id]: !expanded }))
                        }
                        className="text-[11px] font-heading text-primary cursor-pointer"
                      >
                        {expanded ? "Less" : "More"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Comments Section */}
      <section id="comments" className="space-y-4 pt-2 border-t border-divider">
        <h2 className="font-heading text-sm text-text-primary tracking-wider">
          COMMENTS ({totalComments} total)
        </h2>

        {status === "authenticated" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void postComment(commentBody, null);
            }}
            className="space-y-2"
          >
            <textarea
              rows={3}
              required
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              placeholder="Add your thoughts on this list..."
              className="w-full rounded-sm border border-border bg-surface p-3 text-sm text-text-primary focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold cursor-pointer"
            >
              POST COMMENT
            </button>
          </form>
        ) : (
          <div className="rounded-md border border-border bg-surface p-4 flex items-center justify-between gap-4">
            <span className="text-xs text-text-secondary">
              Sign in to join the conversation.
            </span>
            <Link
              href={`/login?next=${encodeURIComponent(`/lists/${list.id}#comments`)}`}
              className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
            >
              LOGIN
            </Link>
          </div>
        )}

        <div className="space-y-3">
          {comments.map((c) => {
            const showReplies = expandedReplies[c.id] ?? c.replies.length > 0;
            return (
              <div
                key={c.id}
                className="rounded-md border border-border bg-surface p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <Link
                    href={`/profile/${c.user.handle}`}
                    className="flex items-center gap-2 font-bold text-text-primary hover:text-primary"
                  >
                    <img
                      src={c.user.image || "/avatars/cat-violet.svg"}
                      alt={c.user.name || c.user.handle}
                      className="w-5 h-5 rounded-xs"
                    />
                    <span>{c.user.name || c.user.handle}</span>
                  </Link>
                  <span className="text-text-tertiary">{formatRelativeTime(c.createdAt)}</span>
                </div>

                <p className="text-sm text-text-secondary">{c.body}</p>

                <div className="flex items-center gap-4 text-xs text-text-tertiary">
                  <button
                    type="button"
                    onClick={() => {
                      if (status !== "authenticated") {
                        setGateText("reply to comments!");
                        return;
                      }
                      setReplyTargetId(replyTargetId === c.id ? null : c.id);
                    }}
                    className="hover:text-primary cursor-pointer"
                  >
                    Reply
                  </button>
                  {c.replies.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedReplies((prev) => ({ ...prev, [c.id]: !showReplies }))
                      }
                      className="text-primary cursor-pointer"
                    >
                      {showReplies
                        ? `Hide ${c.replies.length} ${c.replies.length === 1 ? "reply" : "replies"}`
                        : `${c.replies.length} ${c.replies.length === 1 ? "reply" : "replies"}`}
                    </button>
                  )}
                </div>

                {replyTargetId === c.id && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void postComment(replyBody, c.id);
                    }}
                    className="flex gap-2 pt-2"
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

                {showReplies && c.replies.length > 0 && (
                  <div className="pl-4 border-l border-border-light space-y-2.5 pt-2">
                    {c.replies.map((rep) => (
                      <div key={rep.id} className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/profile/${rep.user.handle}`}
                            className="font-bold text-text-primary hover:text-primary"
                          >
                            {rep.user.name || rep.user.handle}
                          </Link>
                          <span className="text-text-tertiary">
                            {formatRelativeTime(rep.createdAt)}
                          </span>
                        </div>
                        <p className="text-text-secondary text-sm">{rep.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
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
