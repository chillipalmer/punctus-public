// Tonal drills (rulebook-tonal-drills.md): spot the error and reduce to the basis in the Tonal
// profile, as Kennan sets them (Workbook pp.2, 9 and 35).
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function tonal(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
}

test("spot the error in a 2:1 line: the beat is found, then the feedback shows", async ({
  page,
}) => {
  await tonal(page);
  await page.getByLabel("Spot the error").check();
  await page.getByTestId("stage").locator('input[value="2:1"]').check();
  const spot = page.getByTestId("spot");
  await expect(spot).toBeVisible({ timeout: 60_000 });
  await expect(spot).toContainText(/Which beat has the (mistake|weakness)/);
  // stages without drills are not offered
  await expect(page.getByTestId("stage").locator('input[value="div"]')).toBeDisabled();
  const beats = spot.getByTestId("spot-bar");
  const n = await beats.count();
  expect(n).toBe(9);
  for (let i = 0; i < n; i++) {
    await beats.nth(i).click();
    if (await spot.getByText("Found it").isVisible()) break;
  }
  await expect(spot.getByText("Found it")).toBeVisible();
  await expect(spot).toContainText("beat");
});

test("reduce Punctus's 2:1 line to its basis, then name a chord", async ({ page }) => {
  await tonal(page);
  await page.getByLabel("Reduce to the frame").check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Reduce to the basis");
  await expect(page.getByTestId("reference-score")).toBeVisible();
  await expect(page.getByTestId("passage-origin")).toHaveValue("punctus");
  // K1, 2:1 below: B3 on beat 2 is a passing note under ii, not its basis
  await enter(page, "C4 B3");
  await expect(page.locator(".feedback")).toContainText("Beat 2: B3 is in the passage here");
  await page.keyboard.press("ArrowLeft");
  await enter(page, "D4 A3 B3 F3 A3 C4 G3 C4");
  await expect(page.getByTestId("feedback-headline")).toHaveText(/^Correct/);
  // Punctus's chords stay hidden on the student's own basis; a wrong one is marked
  await expect(page.locator('[data-testid=numeral][data-beat="1"]')).toHaveText("");
  await page.locator('[data-testid=numeral][data-beat="1"]').click();
  await page.getByTestId("pin-option").filter({ hasText: /^vi6/ }).first().click();
  await expect(page.locator(".feedback")).toContainText("Beat 1: the passage's notes");
  // the answer, with its chords, at any time
  await page.getByTestId("view-reduction").click();
  await expect(page.getByTestId("reduction")).toContainText("Beat 3: A3 (vi)");
});

// Three voices (rulebook-tonal-drills.md §6; Workbook pp.45-46)
for (const stage of ["1:1", "2:1"] as const)
  test(`spot the error in three voices, ${stage}`, async ({ page }) => {
    await tonal(page);
    await page.getByLabel("Spot the error").check();
    await ready(page);
    await page.getByTestId("voices").locator('input[value="3"]').check();
    const spot = page.getByTestId("spot");
    await expect(spot).toBeVisible({ timeout: 60_000 });
    await ready(page);
    if (stage === "2:1") {
      await page.getByTestId("stage").locator('input[value="2:1"]').check();
      await expect(page.getByTestId("exercise-heading")).toContainText("Two notes a beat", {
        timeout: 60_000,
      });
      await ready(page);
    }
    await expect(page.getByTestId("stage").locator('input[value="3:1"]')).toBeDisabled();
    await expect(page.getByTestId("exercise-heading")).toBeVisible();
    const beats = spot.getByTestId("spot-bar");
    // A drill still being made can replace the one on screen: try the beats until one is found.
    await expect(async () => {
      const n = await beats.count();
      expect(n).toBeGreaterThan(7);
      for (let i = 0; i < n; i++) {
        await beats.nth(i).click({ timeout: 2_000 });
        if (await spot.getByText("Found it").isVisible()) break;
      }
      await expect(spot.getByText("Found it")).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 60_000 });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
  });
