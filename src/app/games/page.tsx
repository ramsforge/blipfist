import type { Metadata } from "next";
import { queryCatalog } from "@/lib/queries/games";
import { searchAndImportExternalGames } from "@/lib/providers/catalog";
import { GamesCatalogClient } from "@/components/GamesCatalogClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Games",
};

function toArray(val: string | string[] | undefined): string[] {
  if (!val) return [];
  return Array.isArray(val) ? val.filter(Boolean) : [val].filter(Boolean);
}

export default async function GamesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const tab = typeof sp.tab === "string" ? sp.tab : "trending";
  const sort = typeof sp.sort === "string" ? sp.sort : tab === "popular" ? "popularity" : "trending";
  const genres = toArray(sp.genre);
  const platforms = toArray(sp.platform);
  const yearFromStr = typeof sp.yearFrom === "string" ? sp.yearFrom : "";
  const yearToStr = typeof sp.yearTo === "string" ? sp.yearTo : "";
  const minTier = typeof sp.minTier === "string" ? sp.minTier : "";
  const status = typeof sp.status === "string" ? sp.status : "";
  const esrb = typeof sp.esrb === "string" ? sp.esrb : "";
  const page = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) || 1 : 1;

  const yearFrom = yearFromStr ? Number.parseInt(yearFromStr, 10) : null;
  const yearTo = yearToStr ? Number.parseInt(yearToStr, 10) : null;

  let result = await queryCatalog({
    q: q || undefined,
    tab,
    sort,
    genres,
    platforms,
    yearFrom: Number.isFinite(yearFrom) ? yearFrom : null,
    yearTo: Number.isFinite(yearTo) ? yearTo : null,
    minTier: minTier || undefined,
    status: status || undefined,
    esrb: esrb || undefined,
    page,
    pageSize: 24,
  });

  if (q.trim() && result.total === 0) {
    const imported = await searchAndImportExternalGames(q);
    if (imported > 0) {
      result = await queryCatalog({
        q,
        tab,
        sort,
        genres,
        platforms,
        yearFrom: Number.isFinite(yearFrom) ? yearFrom : null,
        yearTo: Number.isFinite(yearTo) ? yearTo : null,
        minTier: minTier || undefined,
        status: status || undefined,
        esrb: esrb || undefined,
        page,
        pageSize: 24,
      });
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <GamesCatalogClient
        initialGames={result.games}
        total={result.total}
        facets={result.facets}
        currentParams={{
          q,
          tab,
          sort,
          genres,
          platforms,
          yearFrom: yearFromStr,
          yearTo: yearToStr,
          minTier,
          status,
          esrb,
          page,
        }}
      />
    </div>
  );
}
