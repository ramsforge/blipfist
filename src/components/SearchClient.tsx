"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckCircle2, Search, X } from "lucide-react";
import { TierBadge } from "@/components/TierBadge";
import { ListCard, type ListCardData } from "@/components/ListCard";
import { ReviewCard, type ReviewCardData } from "@/components/ReviewCard";
import { cn } from "@/lib/utils";

interface SearchGameRow {
  slug: string;
  title: string;
  coverUrl: string;
  releaseYear: number | null;
  platforms: string[];
  genres: string[];
  communityTier: string | null;
}

interface SearchPlayerRow {
  handle: string;
  name: string | null;
  image: string | null;
  bio: string | null;
  reviewCount: number;
  libraryCount: number;
}

interface SearchClientProps {
  query: string;
  activeTab: string;
  games: SearchGameRow[];
  players: SearchPlayerRow[];
  lists: ListCardData[];
  reviews: ReviewCardData[];
}

export function SearchClient({
  query,
  activeTab,
  games,
  players,
  lists,
  reviews,
}: SearchClientProps) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const [modalOpen, setModalOpen] = useState(false);
  const [reqTitle, setReqTitle] = useState(query);
  const [reqPlatform, setReqPlatform] = useState("PC");
  const [reqNotes, setReqNotes] = useState("");
  const [reqDone, setReqDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const tabs = [
    { id: "all", label: "All" },
    { id: "games", label: `Games ${games.length}` },
    { id: "players", label: `Players ${players.length}` },
    { id: "lists", label: `Lists ${lists.length}` },
    { id: "reviews", label: `Reviews ${reviews.length}` },
  ];

  const submitQuery = (tab = activeTab) => {
    const sp = new URLSearchParams();
    if (text.trim()) sp.set("q", text.trim());
    if (tab !== "all") sp.set("tab", tab);
    router.push(`/search?${sp.toString()}`);
  };

  const handleRequestGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqTitle.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/game-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reqTitle.trim(),
          platform: reqPlatform,
          notes: reqNotes,
        }),
      });
      if (res.ok) {
        setReqDone(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const showGames = activeTab === "all" || activeTab === "games";
  const showPlayers = activeTab === "all" || activeTab === "players";
  const showLists = activeTab === "all" || activeTab === "lists";
  const showReviews = activeTab === "all" || activeTab === "reviews";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
          SEARCH
        </h1>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuery("all");
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-primary absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search games, players, lists, reviews..."
              className="w-full rounded-sm border-2 border-primary/70 bg-surface pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light cursor-pointer"
          >
            SEARCH
          </button>
        </form>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => submitQuery(t.id)}
            className={cn(
              "px-3 py-1.5 rounded-sm font-heading text-xs cursor-pointer transition-colors",
              activeTab === t.id
                ? "bg-primary text-bg-dark font-bold"
                : "bg-surface border border-border text-text-secondary hover:text-text-primary"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {showGames && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-secondary tracking-wider">GAMES</h2>
            {games.length > 0 ? (
              <div className="space-y-2.5">
                {games.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/games/${g.slug}`}
                    className="flex items-center gap-4 rounded-md border border-border bg-surface p-3 hover:border-primary/70 transition-colors"
                  >
                    <img
                      src={g.coverUrl}
                      alt={g.title}
                      className="w-28 aspect-video rounded-xs object-cover shrink-0 border border-divider"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm sm:text-base text-text-primary truncate">
                        {g.title}
                      </h3>
                      <p className="text-xs text-text-tertiary truncate mt-0.5">
                        {g.releaseYear ?? "TBA"} · {g.platforms.slice(0, 4).join(", ")}
                      </p>
                      <p className="text-xs text-text-secondary mt-1 truncate">
                        {g.genres.join(", ")}
                      </p>
                    </div>
                    <TierBadge tier={g.communityTier} size="sm" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-tertiary">No matching games found.</p>
            )}
          </section>
        )}

        {showPlayers && players.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-secondary tracking-wider">PLAYERS</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {players.map((p) => (
                <Link
                  key={p.handle}
                  href={`/profile/${p.handle}`}
                  className="flex items-center gap-3 rounded-md border border-border bg-surface p-3.5 hover:border-primary/70 transition-colors"
                >
                  <img
                    src={p.image || "/avatars/cat-teal.svg"}
                    alt={p.name || p.handle}
                    className="w-10 h-10 rounded-xs shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-text-primary truncate">
                      {p.name || p.handle}
                    </p>
                    <p className="text-xs text-text-tertiary">
                      @{p.handle} · {p.reviewCount} {p.reviewCount === 1 ? "review" : "reviews"} ·{" "}
                      {p.libraryCount} {p.libraryCount === 1 ? "game" : "games"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {showLists && lists.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-secondary tracking-wider">LISTS</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {lists.map((l) => (
                <ListCard key={l.id} list={l} />
              ))}
            </div>
          </section>
        )}

        {showReviews && reviews.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-sm text-text-secondary tracking-wider">REVIEWS</h2>
            <div className="space-y-3">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Request a Game Card */}
      <div className="rounded-md border border-border bg-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-text-secondary">
          Can&apos;t find the game you want? Request{" "}
          <strong className="text-text-primary">
            &ldquo;{query || "your favorite title"}&rdquo;
          </strong>{" "}
          and the team will review it.
        </p>
        <button
          type="button"
          onClick={() => {
            setReqTitle(query);
            setReqDone(false);
            setModalOpen(true);
          }}
          className="px-4 py-2 rounded-sm border border-primary/60 text-primary font-heading text-xs hover:bg-primary/10 transition-colors shrink-0 cursor-pointer"
        >
          REQUEST A GAME
        </button>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-md border border-border-light bg-surface p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-sm text-primary tracking-wider">
                REQUEST A GAME
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reqDone ? (
              <div className="space-y-3 py-2 text-center">
                <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
                <p className="text-sm text-text-primary font-medium">
                  Request logged for &ldquo;{reqTitle}&rdquo;!
                </p>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
                >
                  DONE
                </button>
              </div>
            ) : (
              <form onSubmit={handleRequestGame} className="space-y-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-text-secondary">Game title</span>
                  <input
                    required
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-text-secondary">Primary platform</span>
                  <input
                    value={reqPlatform}
                    onChange={(e) => setReqPlatform(e.target.value)}
                    className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-text-secondary">Notes / release year</span>
                  <textarea
                    rows={3}
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                  />
                </label>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-sm border border-border text-xs font-heading text-text-secondary"
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
                  >
                    {submitting ? "SENDING..." : "SUBMIT REQUEST"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
