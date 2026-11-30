import Link from "next/link";
import { TierBadge } from "@/components/TierBadge";
import { cn } from "@/lib/utils";

export interface GameCardData {
  slug: string;
  title: string;
  coverUrl: string;
  releaseYear: number | null;
  releaseDate?: Date | string | null;
  genres: string[];
  communityTier?: string | null;
  ratingCount?: number;
}

export function GameCard({
  game,
  showFullDate = false,
  rankBadge,
  className,
}: {
  game: GameCardData;
  showFullDate?: boolean;
  rankBadge?: string;
  className?: string;
}) {
  const dateLabel = (() => {
    if (showFullDate && game.releaseDate) {
      const d = typeof game.releaseDate === "string" ? new Date(game.releaseDate) : game.releaseDate;
      if (!Number.isNaN(d.getTime())) {
        return d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
      }
    }
    return game.releaseYear ? String(game.releaseYear) : "TBA";
  })();

  return (
    <Link
      href={`/games/${game.slug}`}
      className={cn(
        "group block rounded-md bg-surface border border-border hover:border-primary/70 transition-all overflow-hidden",
        className
      )}
    >
      <div className="relative aspect-video w-full overflow-hidden bg-surface-dark">
        <img
          src={game.coverUrl}
          alt={game.title}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          loading="lazy"
        />
        {rankBadge && (
          <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded-xs bg-bg-dark/85 border border-border-light font-pixel text-[10px] text-primary">
            {rankBadge}
          </span>
        )}
        {game.communityTier && (
          <div className="absolute top-2 right-2">
            <TierBadge tier={game.communityTier} size="sm" />
          </div>
        )}
      </div>

      <div className="p-2.5 space-y-1">
        <h3 className="font-body font-bold text-sm text-text-primary group-hover:text-primary transition-colors line-clamp-1">
          {game.title}
        </h3>
        <div className="flex items-center justify-between gap-2 text-xs text-text-tertiary">
          <span>{dateLabel}</span>
          {game.genres[0] && (
            <span className="px-1.5 py-0.5 rounded-xs bg-surface-light text-text-secondary text-[11px] truncate">
              {game.genres[0]}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
