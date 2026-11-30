export const TIER_ORDER = ["S", "A", "B", "C", "D", "F"] as const;
export type Tier = (typeof TIER_ORDER)[number];

export const TIER_POINTS: Record<Tier, number> = {
  S: 5,
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  F: 0,
};

export const TIER_STYLES: Record<
  Tier,
  { bg: string; text: string; border: string; label: string }
> = {
  S: { bg: "#ffd700", text: "#050608", border: "#ffe44d", label: "Masterpiece" },
  A: { bg: "#4caf50", text: "#050608", border: "#6ec071", label: "Great" },
  B: { bg: "#2196f3", text: "#ffffff", border: "#4dabf5", label: "Good" },
  C: { bg: "#ff9800", text: "#050608", border: "#ffb74d", label: "Okay" },
  D: { bg: "#9e9e9e", text: "#050608", border: "#bdbdbd", label: "Weak" },
  F: { bg: "#f44336", text: "#ffffff", border: "#f6685e", label: "Skip" },
};

export const LIBRARY_STATUSES = [
  "Plan to Play",
  "Backlog",
  "Playing",
  "Completed",
  "100% Completed",
  "On Hold",
  "Dropped",
] as const;

export type LibraryStatus = (typeof LIBRARY_STATUSES)[number];

export const LIBRARY_PLATFORMS = [
  "Not set",
  "PC",
  "Mobile",
  "Playstation",
  "Xbox",
  "Nintendo",
  "Sega",
  "VR",
] as const;

export const OWNERSHIP_OPTIONS = [
  "Not set",
  "Owned",
  "Not owned",
  "Wishlist",
  "Physical",
  "Digital",
  "Subscription",
  "Borrowed",
  "Gifted",
] as const;

export const RADAR_AXES = [
  { key: "storyScore", label: "Story" },
  { key: "gameplayScore", label: "Gameplay" },
  { key: "graphicsScore", label: "Graphics" },
  { key: "soundScore", label: "Sound" },
  { key: "performanceScore", label: "Performance" },
] as const;

export type RadarScores = {
  story: number | null;
  gameplay: number | null;
  graphics: number | null;
  sound: number | null;
  performance: number | null;
};

export function isValidTier(value: unknown): value is Tier {
  return typeof value === "string" && (TIER_ORDER as readonly string[]).includes(value);
}

/**
 * Computes community tier using BlipList's documented rule:
 * S=5, A=4, B=3, C=2, D=1, F=0; arithmetic mean rounded to nearest tier
 * with .5 ties rounding up. Returns null if no tiers exist.
 */
export function computeCommunityTier(tiers: string[]): Tier | null {
  const valid = tiers.filter(isValidTier);
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, tier) => acc + TIER_POINTS[tier], 0);
  const mean = sum / valid.length;
  const rounded = Math.min(5, Math.max(0, Math.round(mean)));
  return TIER_ORDER.find((t) => TIER_POINTS[t] === rounded) ?? "C";
}

export function computeTierDistribution(tiers: string[]): Record<Tier, number> {
  const dist: Record<Tier, number> = { S: 0, A: 0, B: 0, C: 0, D: 0, F: 0 };
  for (const t of tiers) {
    if (isValidTier(t)) {
      dist[t] += 1;
    }
  }
  return dist;
}

export interface RadarInput {
  storyScore: number | null;
  gameplayScore: number | null;
  graphicsScore: number | null;
  soundScore: number | null;
  performanceScore: number | null;
}

export function computeRadarAverages(entries: RadarInput[]): RadarScores {
  const avg = (values: Array<number | null>): number | null => {
    const nums = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    if (nums.length === 0) return null;
    const raw = nums.reduce((a, b) => a + b, 0) / nums.length;
    return Math.round(raw * 10) / 10;
  };

  return {
    story: avg(entries.map((e) => e.storyScore)),
    gameplay: avg(entries.map((e) => e.gameplayScore)),
    graphics: avg(entries.map((e) => e.graphicsScore)),
    sound: avg(entries.map((e) => e.soundScore)),
    performance: avg(entries.map((e) => e.performanceScore)),
  };
}

export function meetsMinTier(tier: Tier | null, minTier: string | null): boolean {
  if (!minTier || !isValidTier(minTier)) return true;
  if (!tier) return false;
  return TIER_POINTS[tier] >= TIER_POINTS[minTier];
}

export function buildBlipfistVerdict(params: {
  title: string;
  communityTier: Tier | null;
  ratingCount: number;
  distribution: Record<Tier, number>;
  radar: RadarScores;
  statusCounts: {
    playing: number;
    completed: number;
    completed100: number;
  };
  cheapestDeal?: {
    salePrice: number;
    currency: string;
    storeName: string;
    region: string;
  } | null;
}): { summary: string; priceNote: string | null } {
  const { title, communityTier, ratingCount, distribution, radar, statusCounts, cheapestDeal } = params;

  if (!communityTier || ratingCount === 0) {
    return {
      summary: `No community rankings yet for ${title}. Be the first player to drop it into an S–F tier and score its five core pillars.`,
      priceNote: cheapestDeal
        ? `Cheapest legit price right now: $${cheapestDeal.salePrice.toFixed(2)} on ${cheapestDeal.storeName} (${cheapestDeal.region}).`
        : null,
    };
  }

  let modalTier: Tier = communityTier;
  let modalCount = -1;
  for (const t of TIER_ORDER) {
    if (distribution[t] > modalCount) {
      modalCount = distribution[t];
      modalTier = t;
    }
  }
  const modalPct = Math.round((modalCount / ratingCount) * 100);

  const axisPairs: Array<{ name: string; score: number }> = [
    { name: "Story", score: radar.story ?? -1 },
    { name: "Gameplay", score: radar.gameplay ?? -1 },
    { name: "Graphics", score: radar.graphics ?? -1 },
    { name: "Sound", score: radar.sound ?? -1 },
    { name: "Performance", score: radar.performance ?? -1 },
  ].filter((a) => a.score >= 0);

  let radarLine = "";
  if (axisPairs.length >= 2) {
    const sorted = [...axisPairs].sort((a, b) => b.score - a.score);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];
    radarLine = ` ${highest.name} leads at ${highest.score.toFixed(1)}/10, with ${lowest.name} lowest at ${lowest.score.toFixed(1)}/10.`;
  }

  const parts: string[] = [];
  if (statusCounts.completed > 0) parts.push(`${statusCounts.completed} players completed it`);
  if (statusCounts.completed100 > 0) parts.push(`${statusCounts.completed100} completed it at 100%`);
  if (statusCounts.playing > 0) parts.push(`${statusCounts.playing} are playing it now`);

  const statusLine = parts.length > 0 ? ` ${parts.join(", ").replace(/, ([^,]*)$/, " and $1")}.` : "";

  return {
    summary: `Blipfist players rank ${title} ${communityTier} (${ratingCount} ${ratingCount === 1 ? "rating" : "ratings"}, ${modalPct}% put it in ${modalTier}).${radarLine}${statusLine}`,
    priceNote: cheapestDeal
      ? `Cheapest legit price right now: $${cheapestDeal.salePrice.toFixed(2)} on ${cheapestDeal.storeName} (${cheapestDeal.region}).`
      : null,
  };
}
