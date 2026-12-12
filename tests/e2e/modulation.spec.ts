// Modulating exercises (rulebook-tonal-modulation.md): under the Tonal profile the picker offers
// the modulating cantus in their own group; once complete, the numerals name each key where it
// begins and stack the pivot's two readings, a change of key with no common chord is judged, and
// lesson 10.5 shows them read-only.
import { expect, test, type Page } from "@playwright/test";
import { enter, ready } from "./support";

async function openKM1(page: Page) {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByTestId("settings").getByRole("radio", { name: /Tonal/ }).check();
  await page.keyboard.press("Escape");
  await ready(page);
  const cantus = page.locator("select").filter({ has: page.locator('option[value="kennan-km1"]') });
  await expect(cantus.locator('optgroup[label="Modulation (Kennan ch. 5)"] option')).toHaveCount(8);
  await cantus.selectOption("kennan-km1");
  await ready(page);
}

test("a modulating exercise names the keys and the pivot once complete", async ({ page }) => {
  await openKM1(page);
  // KM1's model below (fixtures/tonal-modulation.json M1-KM1-MODEL)
  await enter(page, "C3 G3 A3 C3 D3 B2 C3 G3 E3 G3 C3 D3 G2");
  const numerals = page.getByTestId("numeral");
  await expect(numerals).toHaveCount(13);
  await expect(numerals.first()).toHaveText("C:I");
  await expect(numerals.nth(3).getByTestId("pivot")).toHaveText("IG:IV");
  await expect(page.locator(".finding.error")).toHaveCount(0);
  // Punctus's kept answer is offered
  await page.getByTestId("ask-solutions").click();
  await expect(page.getByTestId("view-solution").first()).toBeVisible();
});

test("a modulating exercise offers pivots in the pin menu", async ({ page }) => {
  await openKM1(page);
  await enter(page, "C3 G3 A3 C3 D3 B2 C3 G3 E3 G3 C3 D3 G2");
  await page.getByTestId("numeral").nth(3).click();
  await expect(page.getByTestId("pin-option").filter({ hasText: "pivot, C to G" })).not.toHaveCount(
    0,
  );
});

test("lesson 10.5 shows a pivot and names the key of a direct change", async ({ page }) => {
  await page.goto("/#learn");
  await page.getByRole("button", { name: "10.5 Modulation: the pivot chord" }).click();
  const model = page.getByTestId("ex-10.5-model");
  await expect(model.getByTestId("numeral")).toHaveCount(13);
  await expect(model.getByTestId("pivot")).toHaveCount(1);
  // the direct change: no pivot, the new key named where it begins
  const direct = page.getByTestId("ex-10.5-direct");
  await expect(direct.getByTestId("pivot")).toHaveCount(0);
  await expect(direct.getByTestId("numeral").nth(7)).toHaveText("G:V");
});
