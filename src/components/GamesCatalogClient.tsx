"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, ChevronUp, Filter, Search, X } from "lucide-react";
import { GameCard, type GameCardData } from "@/components/GameCard";
import { cn, formatNumberCompact } from "@/lib/utils";

interface GamesCatalogClientProps {
  initialGames: GameCardData[];
  total: number;
  facets: {
    genres: Array<{ name: string; count: number }>;
    platforms: Array<{ name: string; count: number }>;
  };
  currentParams: {
    q: string;
    tab: string;
    sort: string;
    genres: string[];
    platforms: string[];
    yearFrom: string;
    yearTo: string;
    minTier: string;
    status: string;
    esrb: string;
    page: number;
  };
}

const TABS = [
  { id: "trending", label: "Trending" },
  { id: "popular", label: "Popular" },
  { id: "recent", label: "Recent" },
  { id: "upcoming", label: "Upcoming" },
  { id: "top-rated", label: "Top rated" },
];

const SORT_OPTIONS = [
  { id: "trending", label: "Trending" },
  { id: "popularity", label: "Popularity" },
  { id: "highest-rated", label: "Highest rated" },
  { id: "newest", label: "Newest first" },
  { id: "oldest", label: "Oldest first" },
  { id: "most-viewed", label: "Most viewed" },
  { id: "recently-added", label: "Recently added" },
];

const STATUS_OPTIONS = [
  "Released",
  "Early access",
  "Alpha",
  "Beta",
  "Cancelled",
  "Rumored",
  "TBA",
];

const ESRB_OPTIONS = ["E", "E10+", "T", "M", "AO", "RP"];

export function GamesCatalogClient({
  initialGames,
  total,
  facets,
  currentParams,
}: GamesCatalogClientProps) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(currentParams.q);
  const [filtersOpen, setFiltersOpen] = useState(
    Boolean(
      currentParams.genres.length ||
        currentParams.platforms.length ||
        currentParams.yearFrom ||
        currentParams.yearTo ||
        currentParams.minTier ||
        currentParams.status ||
        currentParams.esrb
    )
  );
  const [yearFrom, setYearFrom] = useState(currentParams.yearFrom);
  const [yearTo, setYearTo] = useState(currentParams.yearTo);

  const navigate = (overrides: Partial<typeof currentParams>) => {
    const merged = { ...currentParams, ...overrides };
    const sp = new URLSearchParams();
    if (merged.q.trim()) sp.set("q", merged.q.trim());
    if (merged.tab && merged.tab !== "trending") sp.set("tab", merged.tab);
    if (merged.sort && merged.sort !== "trending") sp.set("sort", merged.sort);
    for (const g of merged.genres) sp.append("genre", g);
    for (const p of merged.platforms) sp.append("platform", p);
    if (merged.yearFrom) sp.set("yearFrom", merged.yearFrom);
    if (merged.yearTo) sp.set("yearTo", merged.yearTo);
    if (merged.minTier) sp.set("minTier", merged.minTier);
    if (merged.status) sp.set("status", merged.status);
    if (merged.esrb && !merged.q.trim()) sp.set("esrb", merged.esrb);
    if (merged.page > 1) sp.set("page", String(merged.page));
    const qs = sp.toString();
    router.push(qs ? `/games?${qs}` : "/games");
  };

  const toggleItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const isSearching = Boolean(currentParams.q.trim());
  const totalPages = Math.max(1, Math.ceil(total / 24));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
            GAMES
          </h1>
          <p className="text-xs text-text-tertiary mt-1">
            {total} {total === 1 ? "game" : "games"} matching current filters
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ q: searchText, page: 1 });
          }}
          className="flex gap-2 w-full md:w-96"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-tertiary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search games"
              className="w-full rounded-sm border border-border bg-surface pl-9 pr-3 py-2 text-sm text-text-primary placeholder:text-text-tertiary focus:border-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light cursor-pointer"
          >
            SEARCH
          </button>
        </form>
      </div>

      {isSearching && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface px-4 py-2.5 text-xs">
          <span className="text-text-secondary">
            Showing games matching <strong className="text-text-primary">&ldquo;{currentParams.q}&rdquo;</strong>
          </span>
          <Link
            href={`/search?q=${encodeURIComponent(currentParams.q)}`}
            className="font-heading text-primary hover:text-primary-light"
          >
            Search players, lists and reviews →
          </Link>
        </div>
      )}

      {/* Tabs + Filters + Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((t) => {
            const active = currentParams.tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => navigate({ tab: t.id, page: 1 })}
                className={cn(
                  "px-3 py-1.5 rounded-sm font-heading text-xs transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-bg-dark font-bold"
                    : "bg-surface text-text-secondary border border-border hover:text-text-primary"
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-border bg-surface text-xs font-heading text-text-secondary hover:text-text-primary hover:border-border-light cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filters</span>
            {filtersOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <select
            aria-label="Sort games"
            value={currentParams.sort}
            onChange={(e) => navigate({ sort: e.target.value, page: 1 })}
            className="rounded-sm border border-border bg-surface px-3 py-1.5 text-xs text-text-primary focus:border-primary focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Expandable Filters Panel */}
      {filtersOpen && (
        <div className="rounded-md border border-border bg-surface p-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xs text-primary tracking-wider">FILTERS</h2>
            <button
              type="button"
              onClick={() => {
                setYearFrom("");
                setYearTo("");
                setSearchText("");
                router.push("/games");
              }}
              className="inline-flex items-center gap-1 text-xs text-text-tertiary hover:text-text-primary cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Genres */}
            <div className="space-y-2">
              <p className="text-xs font-heading text-text-secondary">Genres</p>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                {facets.genres.map((g) => {
                  const selected = currentParams.genres.includes(g.name);
                  return (
                    <button
                      key={g.name}
                      type="button"
                      onClick={() =>
                        navigate({ genres: toggleItem(currentParams.genres, g.name), page: 1 })
                      }
                      className={cn(
                        "px-2 py-1 rounded-xs text-xs border transition-colors cursor-pointer",
                        selected
                          ? "bg-primary/20 border-primary text-primary"
                          : "bg-surface-dark border-border text-text-secondary hover:border-border-light"
                      )}
                    >
                      {g.name}{" "}
                      <span className="text-text-tertiary ml-0.5">
                        {formatNumberCompact(g.count)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Platforms */}
            <div className="space-y-2">
              <p className="text-xs font-heading text-text-secondary">Platforms</p>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                {facets.platforms.map((p) => {
                  const selected = currentParams.platforms.includes(p.name);
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        navigate({ platforms: toggleItem(currentParams.platforms, p.name), page: 1 })
                      }
                      className={cn(
                        "px-2 py-1 rounded-xs text-xs border transition-colors cursor-pointer",
                        selected
                          ? "bg-primary/20 border-primary text-primary"
                          : "bg-surface-dark border-border text-text-secondary hover:border-border-light"
                      )}
                    >
                      {p.name}{" "}
                      <span className="text-text-tertiary ml-0.5">
                        {formatNumberCompact(p.count)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Years + Min Rating */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-heading text-text-secondary">Release years</p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="From"
                    value={yearFrom}
                    onChange={(e) => setYearFrom(e.target.value)}
                    onBlur={() => navigate({ yearFrom, page: 1 })}
                    className="w-24 rounded-sm border border-border bg-surface-dark px-2.5 py-1.5 text-xs text-text-primary focus:border-primary focus:outline-none"
                  />
                  <span className="text-text-tertiary text-xs">to</span>
                  <input
                    type="number"
                    placeholder="To"
                    value={yearTo}
                    onChange={(e) => setYearTo(e.target.value)}
                    onBlur={() => navigate({ yearTo, page: 1 })}
                    className="w-24 rounded-sm border border-border bg-surface-dark px-2.5 py-1.5 text-xs text-text-primary focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-heading text-text-secondary">Minimum rating</p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { tier: "S", label: "S tier" },
                    { tier: "A", label: "A tier & up" },
                    { tier: "B", label: "B tier & up" },
                    { tier: "C", label: "C tier & up" },
                  ].map((opt) => (
                    <button
                      key={opt.tier}
                      type="button"
                      onClick={() =>
                        navigate({
                          minTier: currentParams.minTier === opt.tier ? "" : opt.tier,
                          page: 1,
                        })
                      }
                      className={cn(
                        "px-2.5 py-1 rounded-xs text-xs border cursor-pointer",
                        currentParams.minTier === opt.tier
                          ? "bg-primary/20 border-primary text-primary"
                          : "bg-surface-dark border-border text-text-secondary"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="space-y-1.5">
              <p className="text-xs font-heading text-text-secondary">Status</p>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() =>
                      navigate({ status: currentParams.status === st ? "" : st, page: 1 })
                    }
                    className={cn(
                      "px-2.5 py-1 rounded-xs text-xs border cursor-pointer",
                      currentParams.status === st
                        ? "bg-primary/20 border-primary text-primary"
                        : "bg-surface-dark border-border text-text-secondary"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* ESRB */}
            <div className="space-y-1.5">
              <p className="text-xs font-heading text-text-secondary">ESRB rating</p>
              {isSearching ? (
                <p className="text-xs text-text-tertiary italic">
                  Not available while searching.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {ESRB_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() =>
                        navigate({ esrb: currentParams.esrb === r ? "" : r, page: 1 })
                      }
                      className={cn(
                        "px-2.5 py-1 rounded-xs text-xs border cursor-pointer",
                        currentParams.esrb === r
                          ? "bg-primary/20 border-primary text-primary"
                          : "bg-surface-dark border-border text-text-secondary"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Game Grid */}
      {initialGames.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {initialGames.map((game) => (
            <GameCard
              key={game.slug}
              game={game}
              showFullDate={currentParams.tab === "upcoming"}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-md border border-border bg-surface p-10 text-center space-y-3">
          <p className="text-sm text-text-secondary">No games matched those filters.</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/games")}
              className="px-4 py-2 rounded-sm border border-border text-xs font-heading text-text-primary hover:border-primary"
            >
              RESET FILTERS
            </button>
            {isSearching && (
              <Link
                href={`/search?q=${encodeURIComponent(currentParams.q)}`}
                className="px-4 py-2 rounded-sm bg-primary text-bg-dark text-xs font-heading font-bold"
              >
                REQUEST &ldquo;{currentParams.q}&rdquo;
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={currentParams.page <= 1}
            onClick={() => navigate({ page: currentParams.page - 1 })}
            className="px-3 py-1.5 rounded-sm border border-border bg-surface text-xs font-heading disabled:opacity-40 cursor-pointer"
          >
            PREV
          </button>
          <span className="text-xs text-text-secondary">
            Page {currentParams.page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={currentParams.page >= totalPages}
            onClick={() => navigate({ page: currentParams.page + 1 })}
            className="px-3 py-1.5 rounded-sm border border-border bg-surface text-xs font-heading disabled:opacity-40 cursor-pointer"
          >
            NEXT
          </button>
        </div>
      )}
    </div>
  );
}
