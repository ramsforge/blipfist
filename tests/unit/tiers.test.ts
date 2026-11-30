import { describe, expect, it } from "vitest";
import {
  buildBlipfistVerdict,
  computeCommunityTier,
  computeRadarAverages,
  computeTierDistribution,
  meetsMinTier,
} from "@/lib/tiers";

describe("computeCommunityTier", () => {
  it("returns null for empty or invalid tiers", () => {
    expect(computeCommunityTier([])).toBeNull();
    expect(computeCommunityTier(["Z", "X"])).toBeNull();
  });

  it("computes arithmetic mean rounded to nearest tier with .5 ties rounding up", () => {
    // S(5) + A(4) = 4.5 -> rounds up to 5 (S)
    expect(computeCommunityTier(["S", "A"])).toBe("S");
    // A(4) + B(3) = 3.5 -> rounds up to 4 (A)
    expect(computeCommunityTier(["A", "B"])).toBe("A");
    // C(2) + D(1) = 1.5 -> rounds up to 2 (C)
    expect(computeCommunityTier(["C", "D"])).toBe("C");
    // D(1) + F(0) = 0.5 -> rounds up to 1 (D)
    expect(computeCommunityTier(["D", "F"])).toBe("D");
    // S(5) + F(0) + F(0) = 1.66 -> rounds to 2 (C)
    expect(computeCommunityTier(["S", "F", "F"])).toBe("C");
  });
});

describe("computeTierDistribution & meetsMinTier", () => {
  it("tallies all six tiers accurately", () => {
    expect(computeTierDistribution(["S", "S", "A", "C", "F", "invalid"])).toEqual({
      S: 2,
      A: 1,
      B: 0,
      C: 1,
      D: 0,
      F: 1,
    });
  });

  it("checks minimum tier thresholds", () => {
    expect(meetsMinTier("S", "A")).toBe(true);
    expect(meetsMinTier("A", "A")).toBe(true);
    expect(meetsMinTier("B", "A")).toBe(false);
    expect(meetsMinTier(null, "C")).toBe(false);
    expect(meetsMinTier(null, null)).toBe(true);
  });
});

describe("computeRadarAverages & buildBlipfistVerdict", () => {
  it("averages non-null 5-axis scores rounded to 1 decimal place", () => {
    const radar = computeRadarAverages([
      { storyScore: 10, gameplayScore: 7, graphicsScore: 10, soundScore: 10, performanceScore: 7 },
      { storyScore: 9, gameplayScore: 9, graphicsScore: 9, soundScore: 8, performanceScore: null },
    ]);
    expect(radar).toEqual({
      story: 9.5,
      gameplay: 8,
      graphics: 9.5,
      sound: 9,
      performance: 7,
    });
  });

  it("formats verdict summary with modal tier percentage, radar extremes, and deal", () => {
    const verdict = buildBlipfistVerdict({
      title: "Red Dead Redemption 2",
      communityTier: "A",
      ratingCount: 4,
      distribution: { S: 2, A: 1, B: 1, C: 0, D: 0, F: 0 },
      radar: { story: 9.5, gameplay: 8.0, graphics: 9.8, sound: 9.0, performance: 7.5 },
      statusCounts: { playing: 1, completed: 2, completed100: 1 },
      cheapestDeal: { salePrice: 14.96, currency: "USD", storeName: "GameBillet", region: "US" },
    });
    expect(verdict.summary).toContain("rank Red Dead Redemption 2 A (4 ratings, 50% put it in S)");
    expect(verdict.summary).toContain("Graphics leads at 9.8/10");
    expect(verdict.summary).toContain("Performance lowest at 7.5/10");
    expect(verdict.priceNote).toContain("$14.96 on GameBillet (US)");
  });
});
