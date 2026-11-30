import { NextResponse } from "next/server";
import { queryCatalog } from "@/lib/queries/games";
import { searchAndImportExternalGames } from "@/lib/providers/catalog";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? undefined;
  const tab = searchParams.get("tab") ?? undefined;
  const sort = searchParams.get("sort") ?? undefined;
  const genres = searchParams.getAll("genre").filter(Boolean);
  const platforms = searchParams.getAll("platform").filter(Boolean);
  const yearFromRaw = searchParams.get("yearFrom");
  const yearToRaw = searchParams.get("yearTo");
  const minTier = searchParams.get("minTier") ?? undefined;
  const status = searchParams.get("status") ?? undefined;
  const esrb = searchParams.get("esrb") ?? undefined;
  const page = Number.parseInt(searchParams.get("page") ?? "1", 10) || 1;
  const pageSize = Number.parseInt(searchParams.get("pageSize") ?? "24", 10) || 24;

  const yearFrom = yearFromRaw ? Number.parseInt(yearFromRaw, 10) : null;
  const yearTo = yearToRaw ? Number.parseInt(yearToRaw, 10) : null;

  let result = await queryCatalog({
    q,
    tab,
    sort,
    genres,
    platforms,
    yearFrom: Number.isFinite(yearFrom) ? yearFrom : null,
    yearTo: Number.isFinite(yearTo) ? yearTo : null,
    minTier,
    status,
    esrb,
    page,
    pageSize,
  });

  if (q && result.total === 0) {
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
        minTier,
        status,
        esrb,
        page,
        pageSize,
      });
    }
  }

  return NextResponse.json(result);
}
