import { describe, expect, it } from "vitest";
import { normalizeDealPrices } from "@/lib/providers/deals";

describe("normalizeDealPrices", () => {
  const sample = [
    {
      id: "1",
      storeName: "Steam",
      region: "US",
      currency: "USD",
      regularPrice: 59.99,
      salePrice: 19.79,
      discountPct: 67,
      dealUrl: "https://example.com",
      fetchedAt: new Date(),
    },
  ];

  it("keeps US USD prices unchanged", () => {
    const res = normalizeDealPrices(sample, "US");
    expect(res[0].currency).toBe("USD");
    expect(res[0].salePrice).toBe(19.79);
  });

  it("converts USD baseline cleanly to EU EUR", () => {
    const res = normalizeDealPrices(sample, "EU");
    expect(res[0].region).toBe("EU");
    expect(res[0].currency).toBe("EUR");
    expect(res[0].salePrice).toBeCloseTo(18.21, 2);
  });
});
