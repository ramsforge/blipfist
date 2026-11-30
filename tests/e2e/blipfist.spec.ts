import { expect, test } from "@playwright/test";

test.describe("Blipfist core flows", () => {
  test("home page renders Blipfist branding, debate banner, hero, spotlight, and widgets", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "BLIPFIST" }).first()).toBeVisible();
    await expect(page.getByText("TODAY'S DEBATE")).toBeVisible();
    await expect(page.getByText("RANK EVERY GAME YOU'VE PLAYED, S TO F.")).toBeVisible();
    await expect(page.getByText("INSERT COIN")).toBeVisible();

    // Test Mute toggle & Insert Coin spin
    await page.getByRole("button", { name: /Mute sounds/i }).click();
    await expect(page.getByRole("button", { name: /Unmute sounds/i })).toBeVisible();

    await page.getByRole("button", { name: /SPIN/i }).click();
    await expect(page.getByRole("button", { name: /SPIN/i })).toBeVisible();
  });

  test("games catalog filtering, search, and ESRB search guard", async ({ page }) => {
    await page.goto("/games");
    await expect(page.getByRole("heading", { name: "GAMES" })).toBeVisible();

    await page.getByRole("button", { name: /Filters/i }).click();
    await expect(page.getByText("ESRB rating")).toBeVisible();

    await page.getByPlaceholder("Search games").fill("Zelda");
    await page.getByRole("button", { name: "SEARCH" }).click();
    await expect(page).toHaveURL(/q=Zelda/);
    await expect(page.getByText("Not available while searching.")).toBeVisible();
    await expect(page.getByText("The Legend of Zelda: Breath of the Wild").first()).toBeVisible();
  });

  test("game detail page displays verdict, deals, radar, and library modal", async ({ page }) => {
    await page.goto("/games/red-dead-redemption-2");
    await expect(page.getByRole("heading", { name: /RED DEAD REDEMPTION 2/i })).toBeVisible();
    await expect(page.getByText("BLIPFIST VERDICT")).toBeVisible();
    await expect(page.getByText("WHERE TO BUY")).toBeVisible();
    await expect(page.getByRole("img", { name: /5-axis game rating radar chart/i })).toBeVisible();

    await page.getByRole("button", { name: /ADD TO LIBRARY/i }).click();
    await expect(page.getByText("YOUR RATING")).toBeVisible();
    await page.getByRole("button", { name: "CANCEL" }).click();
  });

  test("signup, login, quick track, debate vote, and list view work end-to-end", async ({
    page,
  }) => {
    const suffix = Date.now().toString(36);
    const handle = `e2e_${suffix}`;
    const email = `${handle}@blipfist.test`;

    await page.goto("/signup");
    await page.getByPlaceholder("gamer123").fill(handle);
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("••••••••").fill("StrongPass#2026");
    await page.getByRole("button", { name: "CREATE ACCOUNT" }).click();

    await expect(page.getByText(`@${handle}`).first()).toBeVisible({ timeout: 15_000 });

    // Track a game on detail page
    await page.goto("/games/elden-ring");
    await page.getByRole("button", { name: "Playing", exact: true }).click();
    await expect(page.getByRole("button", { name: /IN LIBRARY/i })).toBeVisible({
      timeout: 10_000,
    });

    // Vote in daily debate
    await page.goto("/d/mario-kart");
    await page.getByRole("button", { name: "S", exact: true }).first().click();
    await expect(page.getByText(/1 person voted|people voted/)).toBeVisible();

    // Check tier lists & lists
    await page.goto("/tier-lists/fromsoftware");
    await expect(page.getByRole("heading", { name: /FROMSOFTWARE GAMES TIER LIST/i })).toBeVisible();
    await page.goto("/lists");
    await expect(page.getByRole("heading", { name: "LISTS" })).toBeVisible();
  });
});
