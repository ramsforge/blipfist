import { prisma } from "@/lib/db";

const CHEAPSHARK_STORES: Record<string, string> = {
  "1": "Steam",
  "2": "GamersGate",
  "3": "Green Man Gaming",
  "7": "GOG",
  "8": "Origin",
  "11": "Humble Store",
  "13": "Ubisoft Store",
  "15": "Fanatical",
  "21": "WinGameStore",
  "23": "GameBillet",
  "24": "Voidu",
  "25": "Epic Games Store",
  "27": "Gamesplanet",
  "28": "Gamesload",
  "29": "2Game",
  "30": "IndieGala",
  "35": "DreamGame",
};

const ONE_HOUR_MS = 60 * 60 * 1000;

const REGION_FX: Record<string, { currency: string; rate: number }> = {
  US: { currency: "USD", rate: 1 },
  EU: { currency: "EUR", rate: 0.92 },
  UK: { currency: "GBP", rate: 0.79 },
  CA: { currency: "CAD", rate: 1.38 },
};

export interface StoreListingDTO {
  id: string;
  storeName: string;
  region: string;
  currency: string;
  regularPrice: number;
  salePrice: number;
  discountPct: number;
  dealUrl: string;
  fetchedAt: Date;
}

interface CheapSharkGameMatch {
  gameID: string;
  external: string;
  cheapest: string;
}

interface CheapSharkDealRow {
  storeID: string;
  dealID: string;
  price: string;
  retailPrice: string;
  savings: string;
}

export function normalizeDealPrices(
  rows: StoreListingDTO[],
  region: string
): StoreListingDTO[] {
  const fx = REGION_FX[region] ?? REGION_FX.US;
  if (fx.currency === "USD") return rows;

  return rows.map((row) => {
    if (row.currency === fx.currency) return row;
    return {
      ...row,
      region,
      currency: fx.currency,
      regularPrice: Math.round(row.regularPrice * fx.rate * 100) / 100,
      salePrice: Math.round(row.salePrice * fx.rate * 100) / 100,
    };
  });
}

async function fetchFromCheapShark(title: string): Promise<
  Array<{
    storeName: string;
    regularPrice: number;
    salePrice: number;
    discountPct: number;
    dealUrl: string;
  }>
> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);

  try {
    const searchUrl = `https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(
      title
    )}&limit=3`;
    const res = await fetch(searchUrl, {
      signal: controller.signal,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];

    const matches = (await res.json()) as CheapSharkGameMatch[];
    if (!Array.isArray(matches) || matches.length === 0) return [];

    const normalizedTitle = title.toLowerCase().trim();
    const bestMatch =
      matches.find((m) => m.external.toLowerCase().trim() === normalizedTitle) ??
      matches[0];

    const detailRes = await fetch(
      `https://www.cheapshark.com/api/1.0/games?id=${encodeURIComponent(
        bestMatch.gameID
      )}`,
      { signal: controller.signal }
    );
    if (!detailRes.ok) return [];

    const detail = (await detailRes.json()) as { deals?: CheapSharkDealRow[] };
    const deals = detail.deals ?? [];

    const byStore = new Map<
      string,
      {
        storeName: string;
        regularPrice: number;
        salePrice: number;
        discountPct: number;
        dealUrl: string;
      }
    >();

    for (const deal of deals) {
      const storeName = CHEAPSHARK_STORES[deal.storeID];
      if (!storeName) continue;
      const salePrice = Number.parseFloat(deal.price);
      const regularPrice = Number.parseFloat(deal.retailPrice);
      const discountPct = Math.round(Number.parseFloat(deal.savings) || 0);
      if (!Number.isFinite(salePrice) || !Number.isFinite(regularPrice)) continue;

      const existing = byStore.get(storeName);
      if (!existing || salePrice < existing.salePrice) {
        byStore.set(storeName, {
          storeName,
          regularPrice,
          salePrice,
          discountPct: Math.max(0, discountPct),
          dealUrl: `https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(
            deal.dealID
          )}`,
        });
      }
    }

    return [...byStore.values()].sort((a, b) => a.salePrice - b.salePrice);
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function getGameDeals(
  gameId: string,
  title: string,
  region = "US",
  options?: { allowNetwork?: boolean }
): Promise<StoreListingDTO[]> {
  const existing = await prisma.storeListing.findMany({
    where: { gameId, region: "US" },
    orderBy: { salePrice: "asc" },
  });

  const newestFetch = existing.reduce<number>(
    (max, item) => Math.max(max, item.fetchedAt.getTime()),
    0
  );
  const isFresh = existing.length > 0 && Date.now() - newestFetch < ONE_HOUR_MS;

  if (isFresh || options?.allowNetwork === false) {
    return normalizeDealPrices(existing, region);
  }

  const liveDeals = await fetchFromCheapShark(title);
  if (liveDeals.length > 0) {
    const now = new Date();
    await Promise.all(
      liveDeals.slice(0, 8).map((deal) =>
        prisma.storeListing.upsert({
          where: {
            gameId_storeName_region: {
              gameId,
              storeName: deal.storeName,
              region: "US",
            },
          },
          update: {
            regularPrice: deal.regularPrice,
            salePrice: deal.salePrice,
            discountPct: deal.discountPct,
            dealUrl: deal.dealUrl,
            fetchedAt: now,
          },
          create: {
            gameId,
            storeName: deal.storeName,
            region: "US",
            currency: "USD",
            regularPrice: deal.regularPrice,
            salePrice: deal.salePrice,
            discountPct: deal.discountPct,
            dealUrl: deal.dealUrl,
            fetchedAt: now,
          },
        })
      )
    );

    const updated = await prisma.storeListing.findMany({
      where: { gameId, region: "US" },
      orderBy: { salePrice: "asc" },
    });
    return normalizeDealPrices(updated, region);
  }

  return normalizeDealPrices(existing, region);
}
