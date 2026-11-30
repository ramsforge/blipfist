"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { GameCard, type GameCardData } from "@/components/GameCard";

interface CarouselSectionProps {
  title: string;
  seeAllHref: string;
  games: GameCardData[];
  showFullDate?: boolean;
}

export function CarouselSection({
  title,
  seeAllHref,
  games,
  showFullDate = false,
}: CarouselSectionProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 520, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-heading text-base sm:text-lg text-text-primary tracking-wider uppercase">
          {title}
        </h2>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label={`Scroll ${title} backward`}
              className="p-1.5 rounded-sm border border-border bg-surface text-text-secondary hover:text-primary hover:border-border-light"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label={`Scroll ${title} forward`}
              className="p-1.5 rounded-sm border border-border bg-surface text-text-secondary hover:text-primary hover:border-border-light"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <Link
            href={seeAllHref}
            className="text-xs font-heading text-primary hover:text-primary-light transition-colors"
          >
            See all →
          </Link>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 overflow-x-auto no-scrollbar pb-1 snap-x"
      >
        {games.map((game) => (
          <div key={game.slug} className="w-[215px] sm:w-[230px] shrink-0 snap-start">
            <GameCard game={game} showFullDate={showFullDate} />
          </div>
        ))}
      </div>
    </section>
  );
}
