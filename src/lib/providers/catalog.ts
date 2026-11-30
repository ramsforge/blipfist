import { prisma } from "@/lib/db";
import { slugify } from "@/lib/utils";

interface RawgGame {
  id: number;
  slug: string;
  name: string;
  released: string | null;
  background_image: string | null;
  esrb_rating?: { name?: string } | null;
  genres?: Array<{ name: string }>;
  platforms?: Array<{ platform: { name: string } }>;
  tags?: Array<{ name: string }>;
  short_screenshots?: Array<{ image: string }>;
}

function mapEsrb(rawgName?: string | null): string | null {
  if (!rawgName) return null;
  const lower = rawgName.toLowerCase();
  if (lower.includes("everyone 10")) return "E10+";
  if (lower.includes("everyone")) return "E";
  if (lower.includes("teen")) return "T";
  if (lower.includes("mature")) return "M";
  if (lower.includes("adults")) return "AO";
  return "RP";
}

export function isExternalCatalogConfigured(): boolean {
  return Boolean(
    process.env.RAWG_API_KEY ||
      (process.env.TWITCH_CLIENT_ID && process.env.TWITCH_CLIENT_SECRET)
  );
}

/**
 * Queries RAWG when RAWG_API_KEY is configured and upserts matching games
 * into PostgreSQL so any searched title automatically becomes available.
 */
export async function searchAndImportExternalGames(query: string): Promise<number> {
  const apiKey = process.env.RAWG_API_KEY;
  if (!apiKey || !query.trim()) return 0;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);

  try {
    const res = await fetch(
      `https://api.rawg.io/api/games?key=${encodeURIComponent(
        apiKey
      )}&search=${encodeURIComponent(query.trim())}&page_size=6`,
      { signal: controller.signal }
    );
    if (!res.ok) return 0;

    const payload = (await res.json()) as { results?: RawgGame[] };
    const results = payload.results ?? [];
    let imported = 0;

    for (const item of results) {
      if (!item.name || !item.background_image) continue;
      const slug = item.slug || slugify(item.name);
      const releaseDate = item.released ? new Date(item.released) : null;
      const releaseYear =
        releaseDate && !Number.isNaN(releaseDate.getTime())
          ? releaseDate.getUTCFullYear()
          : null;

      await prisma.game.upsert({
        where: { slug },
        update: {},
        create: {
          slug,
          title: item.name,
          description: `${item.name} imported via RAWG catalog sync.`,
          coverUrl: item.background_image,
          accentColor: "#00d2be",
          releaseDate:
            releaseDate && !Number.isNaN(releaseDate.getTime()) ? releaseDate : null,
          releaseYear,
          status:
            releaseDate && releaseDate.getTime() > Date.now()
              ? "TBA"
              : "Released",
          esrbRating: mapEsrb(item.esrb_rating?.name),
          genres: (item.genres ?? []).map((g) => g.name).slice(0, 5),
          platforms: (item.platforms ?? [])
            .map((p) => p.platform.name)
            .slice(0, 8),
          tags: (item.tags ?? []).map((t) => t.name).slice(0, 12),
          screenshots: (item.short_screenshots ?? [])
            .map((s) => s.image)
            .slice(0, 7),
          externalSource: "rawg",
          externalId: String(item.id),
        },
      });
      imported += 1;
    }

    return imported;
  } catch {
    return 0;
  } finally {
    clearTimeout(timeout);
  }
}
