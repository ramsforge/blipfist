"use client";

import Link from "next/link";
import { useState } from "react";
import { MessageSquare } from "lucide-react";
import { LIBRARY_STATUSES, TIER_ORDER, TIER_STYLES, type Tier } from "@/lib/tiers";
import { cn } from "@/lib/utils";

interface LibraryEntryItem {
  id: string;
  status: string;
  platform: string;
  tier: string | null;
  hasReview: boolean;
  game: {
    slug: string;
    title: string;
    coverUrl: string;
  };
}

export function LibraryBoardClient({ entries }: { entries: LibraryEntryItem[] }) {
  const [tierFilter, setTierFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const filtered = entries.filter((e) => {
    if (tierFilter && e.tier !== tierFilter) return false;
    if (statusFilter !== "All" && e.status !== statusFilter) return false;
    return true;
  });

  const unranked = filtered.filter((e) => !e.tier);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-surface p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTierFilter("")}
            className={cn(
              "px-2.5 py-1 rounded-xs font-heading text-xs cursor-pointer border",
              !tierFilter
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-surface-dark text-text-secondary"
            )}
          >
            All tiers
          </button>
          {TIER_ORDER.map((t) => {
            const style = TIER_STYLES[t];
            const active = tierFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(active ? "" : t)}
                style={
                  active
                    ? { backgroundColor: style.bg, color: style.text, borderColor: style.border }
                    : undefined
                }
                className={cn(
                  "w-7 h-7 rounded-xs font-pixel text-xs border cursor-pointer",
                  !active && "border-border bg-surface-dark text-text-secondary"
                )}
              >
                {t}
              </button>
            );
          })}
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-sm border border-border bg-surface-dark px-3 py-1.5 text-xs text-text-primary focus:border-primary focus:outline-none"
        >
          <option value="All">All statuses</option>
          {LIBRARY_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-md border border-border overflow-hidden divide-y divide-border bg-surface">
        {TIER_ORDER.filter((t) => !tierFilter || tierFilter === t).map((t) => {
          const items = filtered.filter((e) => e.tier === t);
          const style = TIER_STYLES[t as Tier];
          return (
            <div key={t} className="grid grid-cols-[68px_1fr] min-h-[96px]">
              <div
                style={{ backgroundColor: style.bg, color: style.text }}
                className="flex flex-col items-center justify-center p-2"
              >
                <span className="font-pixel text-lg font-bold">{t}</span>
                <span className="text-[10px] font-bold opacity-80">{items.length}</span>
              </div>

              <div className="p-3 bg-surface-dark/60 flex flex-wrap gap-3 items-center">
                {items.length > 0 ? (
                  items.map((item) => (
                    <Link
                      key={item.id}
                      href={`/games/${item.game.slug}`}
                      className="w-40 rounded-sm border border-border bg-surface overflow-hidden hover:border-primary transition-colors relative"
                    >
                      <div className="aspect-video relative overflow-hidden">
                        <img
                          src={item.game.coverUrl}
                          alt={item.game.title}
                          className="w-full h-full object-cover"
                        />
                        {item.hasReview && (
                          <span
                            title="Reviewed"
                            className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-bg-dark/85 text-primary text-[10px]"
                          >
                            <MessageSquare className="w-2.5 h-2.5" />1
                          </span>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-bold text-text-primary line-clamp-1">
                          {item.game.title}
                        </p>
                        <p className="text-[10px] text-text-tertiary">{item.status}</p>
                      </div>
                    </Link>
                  ))
                ) : (
                  <span className="text-xs text-text-disabled italic px-2">No games</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {unranked.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-xs text-text-secondary tracking-wider">
            TRACKED WITHOUT TIER ({unranked.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {unranked.map((item) => (
              <Link
                key={item.id}
                href={`/games/${item.game.slug}`}
                className="rounded-sm border border-border bg-surface overflow-hidden hover:border-primary"
              >
                <img
                  src={item.game.coverUrl}
                  alt={item.game.title}
                  className="w-full aspect-video object-cover"
                />
                <div className="p-2">
                  <p className="text-xs font-bold text-text-primary line-clamp-1">
                    {item.game.title}
                  </p>
                  <p className="text-[11px] text-text-tertiary">{item.status}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
