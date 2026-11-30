"use client";

import Link from "next/link";
import { useState } from "react";
import { Gamepad2, Sparkles } from "lucide-react";
import { TierBadge } from "@/components/TierBadge";
import { playCoinSpin } from "@/lib/sound";

interface RandomGameResult {
  slug: string;
  title: string;
  coverUrl: string;
  releaseYear: number | null;
  genres: string[];
  communityTier: string | null;
}

export function InsertCoinWidget({ initialGame }: { initialGame?: RandomGameResult | null }) {
  const [game, setGame] = useState<RandomGameResult | null>(initialGame ?? null);
  const [spinning, setSpinning] = useState(false);

  const handleSpin = async () => {
    playCoinSpin();
    setSpinning(true);
    try {
      const qs = game?.slug ? `?exclude=${encodeURIComponent(game.slug)}` : "";
      const res = await fetch(`/api/games/random${qs}`);
      if (res.ok) {
        const data = (await res.json()) as { game: RandomGameResult | null };
        if (data.game) {
          setGame(data.game);
        }
      }
    } finally {
      setTimeout(() => setSpinning(false), 320);
    }
  };

  return (
    <div className="rounded-md border border-border bg-surface p-4 space-y-3 relative overflow-hidden">
      <div className="flex items-center justify-between">
        <span className="font-pixel text-[10px] text-warning tracking-wider">INSERT COIN</span>
        <Gamepad2 className="w-4 h-4 text-primary" />
      </div>

      <div>
        <h3 className="font-heading text-sm text-text-primary tracking-wider">RANDOM GAME</h3>
        <p className="text-xs text-text-tertiary mt-1">
          Can&apos;t decide what to play? Spin for a random pick from what&apos;s trending.
        </p>
      </div>

      {game && (
        <Link
          href={`/games/${game.slug}`}
          className={`block rounded-sm border border-border bg-surface-dark overflow-hidden hover:border-primary/70 transition-all ${
            spinning ? "opacity-50 scale-[0.98]" : "opacity-100 scale-100"
          }`}
        >
          <div className="relative aspect-video">
            <img src={game.coverUrl} alt={game.title} className="w-full h-full object-cover" />
            {game.communityTier && (
              <div className="absolute top-2 right-2">
                <TierBadge tier={game.communityTier} size="xs" />
              </div>
            )}
          </div>
          <div className="p-2.5">
            <p className="font-bold text-xs text-text-primary line-clamp-1">{game.title}</p>
            <p className="text-[11px] text-text-tertiary">
              {game.releaseYear ?? "TBA"}
              {game.genres[0] ? ` · ${game.genres[0]}` : ""}
            </p>
          </div>
        </Link>
      )}

      <div className="flex items-center justify-between pt-1">
        <span className="font-pixel text-[9px] text-text-tertiary animate-pulse">
          PRESS START
        </span>
        <button
          type="button"
          onClick={handleSpin}
          disabled={spinning}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light disabled:opacity-70 transition-colors cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{spinning ? "SPINNING..." : "SPIN"}</span>
        </button>
      </div>
    </div>
  );
}
