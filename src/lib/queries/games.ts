import { prisma } from "@/lib/db";
import {
  computeCommunityTier,
  computeRadarAverages,
  computeTierDistribution,
  meetsMinTier,
  TIER_POINTS,
  type RadarScores,
  type Tier,
} from "@/lib/tiers";

export interface EnrichedGame {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  accentColor: string;
  releaseDate: Date | null;
  releaseYear: number | null;
  developer: string | null;
  publisher: string | null;
  officialUrl: string | null;
  status: string;
  esrbRating: string | null;
  genres: string[];
  platforms: string[];
  tags: string[];
  screenshots: string[];
  viewCount: number;
  isTrending: boolean;
  isSpotlight: boolean;
  createdAt: Date;
  communityTier: Tier | null;
  ratingCount: number;
  meanPoints: number;
  distribution: Record<Tier, number>;
  radar: RadarScores;
  statusCounts: {
    playing: number;
    completed: number;
    completed100: number;
    onHold: number;
    dropped: number;
    totalLibrary: number;
  };
}

export interface CatalogQueryParams {
  q?: string;
  tab?: string;
  sort?: string;
  genres?: string[];
  platforms?: string[];
  yearFrom?: number | null;
  yearTo?: number | null;
  minTier?: string;
  status?: string;
  esrb?: string;
  page?: number;
  pageSize?: number;
}

export function computeMeanPoints(tiers: string[]): number {
  const valid = tiers.filter((t): t is Tier => t in TIER_POINTS);
  if (valid.length === 0) return -1;
  return valid.reduce((sum, t) => sum + TIER_POINTS[t], 0) / valid.length;
}

async function loadEnrichedGames(): Promise<{
  enriched: EnrichedGame[];
  facets: {
    genres: Array<{ name: string; count: number }>;
    platforms: Array<{ name: string; count: number }>;
  };
}> {
  const allGames = await prisma.game.findMany({
    include: {
      libraryEntries: {
        select: {
          status: true,
          tier: true,
          storyScore: true,
          gameplayScore: true,
          graphicsScore: true,
          soundScore: true,
          performanceScore: true,
        },
      },
    },
  });

  const genreCounts = new Map<string, number>();
  const platformCounts = new Map<string, number>();
  for (const g of allGames) {
    for (const genre of g.genres) {
      genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
    }
    for (const plat of g.platforms) {
      platformCounts.set(plat, (platformCounts.get(plat) ?? 0) + 1);
    }
  }

  const enriched: EnrichedGame[] = allGames.map((g) => {
    const tiers = g.libraryEntries
      .map((e) => e.tier)
      .filter((t): t is string => Boolean(t));
    const communityTier = computeCommunityTier(tiers);
    const distribution = computeTierDistribution(tiers);
    const radar = computeRadarAverages(g.libraryEntries);

    const statusCounts = {
      playing: g.libraryEntries.filter((e) => e.status === "Playing").length,
      completed: g.libraryEntries.filter((e) => e.status === "Completed").length,
      completed100: g.libraryEntries.filter((e) => e.status === "100% Completed").length,
      onHold: g.libraryEntries.filter((e) => e.status === "On Hold").length,
      dropped: g.libraryEntries.filter((e) => e.status === "Dropped").length,
      totalLibrary: g.libraryEntries.length,
    };

    return {
      id: g.id,
      slug: g.slug,
      title: g.title,
      description: g.description,
      coverUrl: g.coverUrl,
      accentColor: g.accentColor,
      releaseDate: g.releaseDate,
      releaseYear: g.releaseYear,
      developer: g.developer,
      publisher: g.publisher,
      officialUrl: g.officialUrl,
      status: g.status,
      esrbRating: g.esrbRating,
      genres: g.genres,
      platforms: g.platforms,
      tags: g.tags,
      screenshots: g.screenshots,
      viewCount: g.viewCount,
      isTrending: g.isTrending,
      isSpotlight: g.isSpotlight,
      createdAt: g.createdAt,
      communityTier,
      ratingCount: tiers.length,
      meanPoints: computeMeanPoints(tiers),
      distribution,
      radar,
      statusCounts,
    };
  });

  return {
    enriched,
    facets: {
      genres: [...genreCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      platforms: [...platformCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
    },
  };
}

function sliceCatalog(enriched: EnrichedGame[], params: CatalogQueryParams) {

  const q = params.q?.trim().toLowerCase() ?? "";
  const now = Date.now();

  let filtered = enriched.filter((g) => {
    if (q) {
      const hay = `${g.title} ${g.developer ?? ""} ${g.genres.join(" ")} ${g.platforms.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (params.tab === "trending" && !q) {
      if (!g.isTrending && g.viewCount < 10000) return false;
    } else if (params.tab === "upcoming") {
      const isFuture =
        g.status === "TBA" ||
        g.status === "Rumored" ||
        (g.releaseDate !== null && g.releaseDate.getTime() > now);
      if (!isFuture) return false;
    } else if (params.tab === "recent") {
      const isReleased = g.status === "Released" || g.status === "Early access";
      if (!isReleased || (g.releaseYear ?? 0) < 2023) return false;
    } else if (params.tab === "top-rated") {
      if (!g.communityTier) return false;
    }

    if (params.genres && params.genres.length > 0) {
      const hasAll = params.genres.every((req) => g.genres.includes(req));
      if (!hasAll) return false;
    }

    if (params.platforms && params.platforms.length > 0) {
      const hasAny = params.platforms.some((req) => g.platforms.includes(req));
      if (!hasAny) return false;
    }

    if (typeof params.yearFrom === "number" && (g.releaseYear ?? 0) < params.yearFrom) {
      return false;
    }
    if (typeof params.yearTo === "number" && (g.releaseYear ?? 9999) > params.yearTo) {
      return false;
    }

    if (params.minTier && !meetsMinTier(g.communityTier, params.minTier)) {
      return false;
    }

    if (params.status && g.status !== params.status) {
      return false;
    }

    // ESRB filter disabled when search query is active (matches BlipList behavior)
    if (!q && params.esrb && g.esrbRating !== params.esrb) {
      return false;
    }

    return true;
  });

  const sortMode =
    params.sort ||
    (params.tab === "popular"
      ? "popularity"
      : params.tab === "recent"
      ? "newest"
      : params.tab === "top-rated"
      ? "highest-rated"
      : params.tab === "upcoming"
      ? "newest"
      : "trending");

  filtered = [...filtered].sort((a, b) => {
    switch (sortMode) {
      case "popularity":
        return (
          b.statusCounts.totalLibrary + b.ratingCount - (a.statusCounts.totalLibrary + a.ratingCount) ||
          b.viewCount - a.viewCount
        );
      case "highest-rated":
        return b.meanPoints - a.meanPoints || b.ratingCount - a.ratingCount || b.viewCount - a.viewCount;
      case "newest":
        return (b.releaseDate?.getTime() ?? 0) - (a.releaseDate?.getTime() ?? 0);
      case "oldest":
        return (a.releaseDate?.getTime() ?? Number.MAX_SAFE_INTEGER) - (b.releaseDate?.getTime() ?? Number.MAX_SAFE_INTEGER);
      case "most-viewed":
        return b.viewCount - a.viewCount;
      case "recently-added":
        return b.createdAt.getTime() - a.createdAt.getTime();
      case "trending":
      default:
        return (
          (b.isTrending ? 1 : 0) - (a.isTrending ? 1 : 0) ||
          b.viewCount - a.viewCount
        );
    }
  });

  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, params.pageSize ?? 24));
  const total = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return {
    games: paged,
    total,
  };
}

export async function queryCatalog(params: CatalogQueryParams): Promise<{
  games: EnrichedGame[];
  total: number;
  facets: {
    genres: Array<{ name: string; count: number }>;
    platforms: Array<{ name: string; count: number }>;
  };
}> {
  const { enriched, facets } = await loadEnrichedGames();
  const sliced = sliceCatalog(enriched, params);
  return { ...sliced, facets };
}

export async function getHomeCatalogSections() {
  const { enriched } = await loadEnrichedGames();
  const trending = sliceCatalog(enriched, { tab: "trending", pageSize: 12 }).games;
  const recent = sliceCatalog(enriched, { tab: "recent", sort: "newest", pageSize: 12 }).games;
  const upcoming = sliceCatalog(enriched, { tab: "upcoming", sort: "newest", pageSize: 12 }).games;
  const spotlight =
    enriched.find((g) => g.isSpotlight) ?? trending[0] ?? enriched[0] ?? null;

  return { trending, recent, upcoming, spotlight };
}
