// Kennan's suspension exercises (rulebook-tonal-suspensions.md): under the Tonal profile, stage IV
// offers labelling the ties of a delayed 1:1 setting in the row under the staves, and stage V
// suspensions made with ties.
import { expect, test } from "@playwright/test";
import { ready } from "./support";

async function tonal(page: import("@playwright/test").Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
}

test("stage IV: label the ties", async ({ page }) => {
  await tonal(page);
  await page.getByTestId("stage").locator('input[value="sync"]').check();
  await ready(page);
  await page.getByTestId("suspensions").locator('input[value="labels-upper"]').check();
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-k1"]') });
  await cantus.selectOption("kennan-k1");
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Label the ties");
  // K1's setting with the upper voice delayed: beat 2 is a 7-6 (fixture SU-L-K1-UP)
  await page.getByTestId("numeral").nth(0).click();
  await page.getByTestId("pin-option").filter({ hasText: "S 7-6" }).click();
  await expect(page.getByTestId("numeral").nth(0)).toContainText("S 7-6");
  // Punctus's answer pins every label
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: true });
});

test("stage V: suspensions made with ties", async ({ page }) => {
  await tonal(page);
  await page.getByTestId("stage").locator('input[value="div"]').check();
  await ready(page);
  await page.getByTestId("suspensions").locator('input[value="ties"]').check();
  await ready(page);
  await expect(page.getByTestId("exercise-heading")).toContainText("Suspensions made with ties");
  await expect(page.locator(".finding")).not.toHaveCount(0);
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
});
